#!/usr/bin/env python3
"""Generate Web/mobile request and response contracts from the backend's explicit API models.

Run from any directory. --check detects drift without writing. Only declared
request fields, actual GET filters and Controller response types are copied;
dynamic third-party/MCP data remains dynamic. Requires the frontend's installed
Prettier and ESLint for stable output.
"""
import argparse
import subprocess

from pathlib import Path
import re,json
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'aio-life-server/src/main/java'
JAVA_COMMENTS_AND_LITERALS=re.compile(r'/\*.*?\*/|//[^\n]*|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'',re.S)
def mask(s):
 return JAVA_COMMENTS_AND_LITERALS.sub(lambda m:re.sub(r'[^\n]',' ',m[0]),s)
def close(s,start,left,right):
 n=0
 for i in range(start,len(s)):
  if s[i]==left:n+=1
  elif s[i]==right:
   n-=1
   if n==0:return i
 raise ValueError(start)
def annotation_end(masked, pos):
 while pos < len(masked) and masked[pos].isspace():pos += 1
 if pos < len(masked) and masked[pos] == '(':
  return pos, close(masked, pos, '(', ')') + 1
 return pos, pos

def annotation_values(arguments, keys, constants):
 # Spring accepts both shorthand and named aliases. Ignore unrelated attributes,
 # including quoted produces, consumes, params and defaultValue strings.
 for argument in split_params(arguments):
  arg=argument.strip()
  if not arg:continue
  named=re.match(r'(\w+)\s*=\s*',arg)
  if named:
   if named[1] not in keys:continue
   arg=arg[named.end():].strip()
  parts=split_params(arg[1:-1]) if arg.startswith('{') and arg.endswith('}') else [arg]
  values=[]
  for part in parts:
   token=part.strip()
   if not token:continue
   if token in constants:values.append(constants[token])
   elif re.fullmatch(r'"(?:\\.|[^"\\])*"',token):values.append(json.loads(token))
   else:raise ValueError(f'Unsupported Spring mapping value: {token}')
  return values or ['']
 return ['']

def mapping_paths(source, masked, match, constants):
 start,end=annotation_end(masked,match.end())
 if start==end:return ['']
 return annotation_values(source[start+1:end-1],('value','path'),constants)

def methods(s):
 # Keep string literals intact for values and remove comments before slicing.
 s=JAVA_COMMENTS_AND_LITERALS.sub(lambda m:' ' if m[0].startswith('/') else m[0],s)
 ms=mask(s);out=[]
 constants={m[1]:json.loads(m[2]) for m in re.finditer(
     r'\bstatic\s+final\s+String\s+(\w+)\s*=\s*("(?:\\.|[^"\\])*")\s*;',s)}
 declaration=re.search(r'\bclass\s+\w+',ms)
 prefix=re.search(r'@RequestMapping\b',ms[:declaration.start()]) if declaration else None
 prefixes=mapping_paths(s,ms,prefix,constants) if prefix else ['']
 for mapping in re.finditer(r'@(Get|Post|Put|Delete|Patch)Mapping\b',ms):
  _,pos=annotation_end(ms,mapping.end())
  # Other method annotations can follow the mapping, including nested annotations.
  while True:
   next_token=re.compile(r'\s*@[\w.]+').match(ms,pos)
   if not next_token:break
   _,pos=annotation_end(ms,next_token.end())
  m=re.compile(r'\s*public\s+(ApiResponse<[\w.<>,?\s]+>|SseEmitter|void)\s+(\w+)\s*\(').match(ms,pos)
  if not m:continue
  end=close(ms,m.end()-1,'(',')')
  paths=mapping_paths(s,ms,mapping,constants)
  for prefix in prefixes:
   for path in paths:
    full_path=prefix.rstrip('/')+'/'+path.lstrip('/') if path else prefix or '/'
    out.append(dict(name=m[2],ret=re.sub(r'\s+', ' ', m[1]),params=s[m.end():end],
                    verb=mapping[1].upper(),path=full_path))
 return out

def split_params(s):
 masked=mask(s);out=[];start=0;depth=0
 for i,ch in enumerate(masked):
  if ch in '(<[{':depth+=1
  elif ch in ')>]}':depth-=1
  elif ch==',' and depth==0:out.append(s[start:i]);start=i+1
 out.append(s[start:]);return out

def without_annotations(s):
 masked=mask(s);stripped=list(s)
 for annotation in re.finditer(r'@[\w.]+',masked):
  end=annotation.end();pos=end
  while pos<len(masked) and masked[pos].isspace():pos+=1
  if pos<len(masked) and masked[pos]=='(':end=close(masked,pos,'(',')')+1
  stripped[annotation.start():end]=' '*(end-annotation.start())
 return ''.join(stripped)

def request_body_type(params):
 for param in split_params(params):
  if not re.search(r'@RequestBody\b',mask(param)):continue
  plain=re.sub(r'\s+',' ',without_annotations(param)).strip()
  plain=re.sub(r'\s*<\s*','<',plain)
  plain=re.sub(r'\s*>','>',plain)
  match=re.search(r'(List<)?([\w.]+)>?\s+\w+\s*$',plain)
  if not match:raise ValueError(f'Unsupported request body declaration: {param}')
  return match
 return None
base=SRC/'top/aiolife'
files={f.stem:f for f in sorted(base.rglob('*.java'))}
models={}
field_rules={}
response_models={}
response_non_null={}
response_field_non_null={}
response_field_types={}
virtual={}
for filename,file in list(files.items()):
 text=file.read_text();masked=mask(text)
 for m in re.finditer(r"public (?:static )?(?:final )?(?:class|record) (\w+)",text):
  start=masked.find("{",m.end());end=close(masked,start,"{","}")
  name=filename+"_"+m[1]
  virtual[name]=(text[m.start():end+1].replace(m[1],name,1) if "record" in m[0] else "public class "+name+" "+text[start:end+1])
  files[name]=file
virtual["ToolCallRequest"]="public record ToolCallRequest(String name, Map<String, Object> arguments) {}"
files["ToolCallRequest"]=base/"mcp/api/McpController.java"

def field_rule(prefix, typ, defaulted=False):
 # Only field/component annotations apply here: List<@NotNull T> does not make
 # the collection mandatory. Non-default validation groups are not unconditional.
 required = False
 for annotation in re.finditer(r'@(?:[\w]+\.)*(NotNull|NotBlank|NotEmpty)\b', mask(prefix)):
  tail = prefix[annotation.end():].lstrip()
  arguments = tail[:close(mask(tail), 0, '(', ')') + 1] if tail.startswith('(') else ''
  groups = re.search(r'\bgroups\s*=\s*(\{[^}]*\}|[\w.]+)', arguments)
  if groups and not re.search(r'\bDefault\.class\b', groups[1]):continue
  required = True
 # Jackson rejects explicit null without making the property mandatory.
 # contentNulls applies to list entries, not the list itself.
 rejects_null = re.search(r'@(?:[\w]+\.)*JsonSetter\s*\([^)]*\bnulls\s*=\s*(?:[\w]+\.)*Nulls\.FAIL\b',mask(prefix))
 # A required, nullable property has to be checked by presence in the service.
 required_property = re.search(r'@(?:[\w]+\.)*Schema\s*\([^)]*\brequiredMode\s*=\s*(?:[\w]+\.)*RequiredMode\.REQUIRED\b',mask(prefix))
 return {'required': bool(required_property) or (required and not defaulted),
         'nullable': not required and not rejects_null and typ not in ('boolean', 'int', 'long', 'double', 'float')}

def collect(name,target=None,target_rules=None):
 target=models if target is None else target
 target_rules=field_rules if target_rules is None else target_rules
 response=target is response_models
 if name in target:return
 if name not in files:return
 p=files[name];s=virtual.get(name,p.read_text());masked=mask(s);data={}
 target[name]=data
 rules=target_rules.setdefault(name,{})
 parent=re.search(r'public class \w+ extends (\w+)',s)
 if parent and parent[1] != 'UpdateFields':
  collect(parent[1],target,target_rules);data.update(target.get(parent[1],{}));rules.update(target_rules.get(parent[1],{}))
 # A class-level NON_NULL omits null properties from the response, so they are
 # optional rather than always present.
 decl=re.search(r'public (?:static )?(?:final )?(?:class|record) '+re.escape(name)+r'\b',s)
 head=s[:decl.start()] if decl else ''
 boundary=max(head.rfind('{'),head.rfind('}'))
 response_non_null[name]=(response_non_null.get(parent[1],False) if parent else False) or 'NON_NULL' in mask(s[boundary+1:len(head)])
 plain=without_annotations(s)
 structure=mask(plain)
 scope=('/vo/','/entity/') if response else ('/req/','/query/')
 for m in re.finditer(r'(?:\b(?:private|protected|public)\s+)?((?:java\.[\w.]+|[A-Z][\w.]*|boolean|int)(?:<[\w<>., ?]+>)?)\s+(\w+)\s*(?:=[^;]+)?;',plain):
  before=masked[:m.start()]
  if before.count('{')-before.count('}')!=1:continue
  typ,field=m.groups()
  if field in ['parentIdSpecified','ratingProvided','avatarFileIdSpecified','providerIdProvided']:continue
  typ=re.sub(r'\s+',' ',typ).replace('< ','<').replace(' >','>')
  boundary=max(structure.rfind(';',0,m.start()),structure.rfind('{',0,m.start()),structure.rfind('}',0,m.start()))
  prefix=s[boundary+1:m.start()]
  if '@JsonIgnore' in mask(prefix):continue
  if 'NON_NULL' in mask(prefix):response_field_non_null.setdefault(name,set()).add(field)
  if response and re.search(r'@JsonSerialize\s*\([^)]*\bCountSerializer\.class', mask(prefix)):
   response_field_types[name,field]='number'
  data[field]=typ
  rules[field]=field_rule(prefix,typ,'=' in m[0])
  nested=re.sub(r'(?:java.util.)?List<([^>]+)>',r'\1',typ)
  if name+'_'+nested in virtual:
   typ=typ.replace(nested,name+'_'+nested);nested=name+'_'+nested;data[field]=typ
  if nested in files and any(seg in str(files[nested]) for seg in scope):collect(nested,target,target_rules)
 record=re.search(r'public record '+re.escape(name)+r'\s*(?:<[^>]*>)?\s*\(',plain)
 if record:
  end=close(mask(plain),record.end()-1,'(',')')
  for component,original in zip(split_params(plain[record.end():end]),split_params(s[record.end():end])):
   match=re.search(r'([\w<>., ?]+)\s+(\w+)\s*$',component.strip())
   if match:
    typ=re.sub(r'\s+',' ',match[1]).replace('< ','<').replace(' >','>')
    nested=re.sub(r'(?:java.util.)?List<([^>]+)>',r'\1',typ)
    nested_name=next((candidate for candidate in (name+'_'+nested,p.stem+'_'+nested) if candidate in virtual), None)
    if nested_name:
     typ=typ.replace(nested,nested_name);nested=nested_name
    data[match[2]]=typ
    type_start=component.index(match[1])
    if response and re.search(r'@JsonSerialize\s*\([^)]*\bCountSerializer\.class', mask(original[:type_start])):
     response_field_types[name,match[2]]='number'
    if 'NON_NULL' in mask(original[:type_start]):response_field_non_null.setdefault(name,set()).add(match[2])
    rules[match[2]]=field_rule(original[:type_start],typ)
    if nested in files and any(seg in str(files[nested]) for seg in scope):collect(nested,target,target_rules)

def resolve_model(name, src, stem):
 if name in files:return name
 if '.' in name:
  outer,inner=name.rsplit('.',1)
  parent=resolve_model(outer,src,stem)
  return parent+'_'+inner if parent and parent+'_'+inner in files else None
 # Imported nested request records can be referenced by their short Java name.
 # Resolve only types declared in this controller or its explicit imports;
 # never guess from unrelated same-named models elsewhere in the repository.
 candidates={stem+'_'+name}&set(files)
 for imported, wildcard in re.findall(r'import\s+(?:static\s+)?(\w+(?:\.\w+)*)(\.\*)?\s*;', src):
  parts = imported.split('.')
  candidate = parts[-1] + '_' + name if wildcard else '_'.join(parts[-2:])
  if (wildcard or parts[-1] == name) and candidate in virtual:
   candidates.add(candidate)
 if len(candidates) == 1:return next(iter(candidates))
 if len(candidates) > 1:raise ValueError(f'Ambiguous model {name}')
 return None

def response_payload(ret):
 if not (ret.startswith('ApiResponse<') and ret.endswith('>')):return None
 inner=ret[len('ApiResponse<'):-1].strip()
 for wrapper in ('PageResp','List','Set','Collection'):
  if inner.startswith(wrapper+'<') and inner.endswith('>'):
   inner=inner[len(wrapper)+1:-1].strip();break
 head=inner.split('<')[0].strip()
 if head.startswith('java.util.'):head=head[len('java.util.'):]
 # Scalars and untyped trees carry no VO of their own.
 if head in ('Void','void','Boolean','boolean','String','Integer','int','Long','long','Double','double','Float','float','BigDecimal','Object','ObjectNode','JsonNode','Map','List'):
  return None
 # Type arguments are dropped: a parameterized declaration is emitted once, in
 # its erased form, rather than monomorphized per call site.
 return head

routes=[];response_routes=0
for p in sorted(base.rglob('*Controller.java')):
 s=p.read_text()
 for m in methods(s):
  q=request_body_type(m['params'])
  if q:
   arr,name=q.groups();name=re.sub(r'^top\.aiolife\.[\w.]+\.pojo\.req\.', '', name).replace('.', '_')
   # JSON-tree endpoints (browser capture) validate their dynamic structure in
   # their own service. An empty generated DTO would silently erase that input.
   if name in ('ObjectNode', 'JsonNode'):continue
   resolved=resolve_model(name,s,p.stem)
   if resolved is None:raise ValueError(f'Unknown request model {name}: {m["verb"]} {m["path"]}')
   name=resolved
   collect(name);routes.append(dict(verb=m['verb'],path=m['path'],model=name,list=bool(arr)))
  payload=response_payload(m['ret'])
  if payload:
   model=resolve_model(payload,s,p.stem)
   if model:
    response_routes+=1;collect(model,response_models,{})
# InputSchema for MCP arguments, raw third-party predictions and menu metadata remain intentionally dynamic.
# These endpoint payloads are already explicit DTOs; their nested data is not arbitrary persistence data.
def ts_type(t, known=None):
 known = models if known is None else known
 if t in known:return t
 if t.startswith(('List<','java.util.List<')):return 'Array<'+ts_type(t[t.index('<')+1:-1],known)+'>'
 if t.startswith(('Map<','java.util.Map<')):return 'Record<string, unknown>'
 if t in ('String','LocalDate','LocalTime','LocalDateTime','Instant'):return 'string'
 if t in ('Long','long'):return 'string'
 if t=='BigDecimal':return 'number | string'
 if t in ('Integer','int','Double','double','Float','float'):return 'number'
 if t in ('Boolean','boolean'):return 'boolean'
 if t=='ProgressStatusEnum':return "'not_started' | 'in_progress' | 'completed' | 'on_hold'"
 return 'unknown'
queries={}
def names(name):
 if name not in files:return []
 s=mask(without_annotations(files[name].read_text()))
 parent=re.search(r'public class \w+(?:<[^>]+>)? extends (\w+)',s)
 inherited=names(parent[1]) if parent else []
 return inherited+[n for n in re.findall(r'\bprivate\s+[\w<>., ?]+\s+(\w+)\s*(?:=[^;]+)?;',s) if n!='condition']

NON_QUERY_BINDINGS={
 'PathVariable', 'RequestHeader', 'CookieValue', 'RequestAttribute', 'SessionAttribute',
 'CurrentUserId', 'CurrentToken',
}
def query_parameters(params):
 keys=[]
 for param in split_params(params):
  masked=mask(param)
  annotations={m[1].split('.')[-1]:m for m in re.finditer(r'@([\w.]+)',masked)}
  if NON_QUERY_BINDINGS.intersection(annotations):continue
  plain=re.sub(r'^final\s+', '', without_annotations(param).strip())
  # Explicit bindings determine the wire name even for new scalar and collection types.
  binding=annotations.get('RequestParam')
  if binding:
   start,end=annotation_end(masked,binding.end())
   value=''
   if start!=end:value=annotation_values(param[start+1:end-1],('value','name'),{})[0]
   if not value and re.match(r'(?:[\w.]+\.)?(?:Map|MultiValueMap)\b',plain):
    raise ValueError(f'Unnamed {plain} binds dynamic query keys; declare individual @RequestParam names')
   name=re.search(r'\s+(\w+)(?:\s*\[\s*\])*$',plain)
   if not name:raise ValueError(f'Cannot extract @RequestParam name from {plain}; check the parameter declaration')
   keys.append(value or name[1])
   continue
  common=re.fullmatch(r'(?:[\w.]+\.)?CommonQuery\s*<\s*([\w.]+)\s*>\s+\w+',plain)
  typed=re.fullmatch(r'([\w.]+)\s+\w+',plain)
  explicit='QueryParams' in annotations
  if explicit or common or (typed and typed[1].endswith('Query')):
   model=common or typed
   fields=names(model[1].split('.')[-1]) if model else []
   if explicit and not fields:
    raise ValueError(f'No query fields resolved for {plain}; check the DTO or extend names() for its declaration')
   if common:keys+=['page','pageSize']
   keys+=fields
   continue
  # Unannotated parameters may also be framework objects, so only infer known types.
  primitive=re.search(r'\b(?:(?:String|int|Integer|Long|long|Boolean|boolean|double|Double|float|Float|BigDecimal)|(?:List|Set)<\s*(?:String|Integer|Long|Boolean)\s*>)\s+(\w+)\s*$',plain)
  if primitive:keys.append(primitive[1])
 return sorted(set(keys))

for p in sorted(base.rglob('*Controller.java')):
 s=p.read_text()
 for m in methods(s):
  if m['verb']!='GET':continue
  try:
   queries[m['path']]=query_parameters(m['params'])
  except ValueError as error:
   raise ValueError(f'{p.relative_to(SRC)}#{m["name"]} GET {m["path"]}: {error}') from error
request_helpers='''
function samePath(pattern: string, path: string): boolean {
  const expected = pattern.split('/');
  const actual = path.split('?')[0]?.split('/') ?? [];
  return expected.length === actual.length && expected.every((part, index) =>
    part.startsWith('{') ? actual[index] !== '' : part === actual[index]);
}

/** GET 只发送接口支持的筛选与分页条件。 */
export function pickQuery(path: string, value: Record<string, unknown>): Record<string, unknown> {
  const entries = Object.entries(queryFields);
  const entry = entries.find(([pattern]) => pattern === path.split('?')[0])
    ?? entries.find(([pattern]) => samePath(pattern, path));
  if (!entry) return value;
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (entry[1].includes(key) && item !== undefined && item !== null) result[key] = item;
  }
  return result;
}

/** 移动端存在动态业务路由，在请求边界按对应 DTO 选择字段。 */
export function minimalRequestPayload(path: string, method: string, value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (method === 'GET') return pickQuery(path, value as Record<string, unknown>);
  const route = requestModels.find((entry) => entry.method === method && entry.path === path.split('?')[0])
    ?? requestModels.find((entry) => entry.method === method && samePath(entry.path, path));
  if (!route) return value;
  return route.list ? pickPayloadList(route.model, value as unknown[]) : pickPayload(route.model, value);
}
'''

def render_contracts(models, routes, queries):
 lines=['/** 自动生成：运行 scripts/generate-api-contracts.py；ID 为字符串，省略 undefined，保留显式 null。 */']
 for name,fields in sorted(models.items()):
  lines.append(f'export interface {name} {{')
  for key,t in fields.items():
   rule=field_rules.get(name,{}).get(key,{'required':False,'nullable':True})
   optional='' if rule['required'] else '?'
   nullable=' | null' if rule['nullable'] else ''
   lines.append(f'  {key}{optional}: {ts_type(t)}{nullable};')
  lines.append('}\n')
 lines.append('export interface ApiRequests {')
 for name in sorted(models):lines.append(f'  {name}: {name};')
 lines.extend(['}\n','const fields: Record<string, Record<string, string | null>> = {'])
 for name,keys in sorted(models.items()):
  lines.append(f'  {name}: {{')
  for key,t in keys.items():
   nested=t[t.index('<')+1:-1] if t.startswith(('List<','java.util.List<')) else t
   lines.append(f'    {key}: {json.dumps(nested) if nested in models else "null"},')
  lines.append('  },')
 lines.extend(['};\n', '''/** 在发送点选择允许的字段，防止列表记录、审计字段和客户端派生字段被整对象回传。 */
export function pickPayload<K extends keyof ApiRequests>(name: K, value: unknown): ApiRequests[K] {
  const input = (value ?? {}) as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(fields[name] ?? {})) {
    if (!Object.hasOwn(input, key) || input[key] === undefined) continue;
    const item = input[key];
    result[key] = nested && item !== null
      ? (Array.isArray(item)
        ? item.map((entry) => entry == null ? null : pickPayload(nested as K, entry))
        : pickPayload(nested as K, item))
      : item;
  }
  return result as unknown as ApiRequests[K];
}

export function pickPayloadList<K extends keyof ApiRequests>(name: K, values: unknown[]): ApiRequests[K][] {
  return values.map((value) => pickPayload(name, value));
}

function sameJsonValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length &&
      a.every((item, index) => sameJsonValue(item, b[index]));
  }
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length &&
    keys.every((key) => Object.hasOwn(right, key) && sameJsonValue(left[key], right[key]));
}

/** 比较同一表单在打开和保存时的独立 JSON 快照。日期先格式化，清空先转 null 或 []，必传 ID 和版本另附。 */
export function changedFields<T extends object>(original: Partial<T>, values: T): Partial<T> {
  const changes: Partial<T> = {};
  for (const key of Object.keys(values) as Array<keyof T>) {
    const value = values[key];
    if (value !== undefined && !sameJsonValue(original[key], value)) changes[key] = value;
  }
  return changes;
}
'''])
 code='\n'.join(lines)
 extra='\nconst queryFields: Record<string, string[]> = '+json.dumps(queries,ensure_ascii=False,indent=2)+';\n'
 extra+='\nconst requestModels: Array<{ method: string; path: string; model: keyof ApiRequests; list: boolean }> = [\n'+''.join('  '+json.dumps(dict(method=r['verb'],path=r['path'],model=r['model'],list=r['list']))+',\n' for r in routes)+'];\n'
 return code+extra+request_helpers+render_responses()

def render_responses():
 # Emitted after the request contract so the request section stays a stable
 # prefix of the generated file as endpoints are added.
 known=set(models)|set(response_models)
 lines=['\n/** 响应模型：Controller 返回类型对应的 VO，用于读取响应。 */']
 for name,fields in sorted(response_models.items()):
  if name in models:continue
  lines.append(f'export interface {name} {{')
  omitted=response_non_null.get(name,False)
  per_field=response_field_non_null.get(name,set())
  for key,t in fields.items():
   field_type=response_field_types.get((name,key),ts_type(t,known))
   if t in ('int','long','double','float','boolean'):
    lines.append(f'  {key}: {field_type};')
   elif omitted or key in per_field:
    lines.append(f'  {key}?: {field_type};')
   else:
    lines.append(f'  {key}: {field_type} | null;')
  lines.append('}\n')
 return '\n'.join(lines)

def main():
 parser = argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--check', action='store_true')
 args = parser.parse_args()
 formatter = ROOT / 'aio-life-front/node_modules/.bin/prettier'
 if not formatter.exists():
  raise SystemExit('Install frontend dependencies before generating contracts (pnpm install).')
 changed = []
 for dest in [ROOT/'aio-life-front/apps/web-antd/src/api/payload.ts', ROOT/'aio-life-mobile/src/services/api-payload.ts']:
  # Keep the Web/mobile payload allowlists aligned with the routes still exposed
  # by the backend; removed modules must not remain in either generated contract.
  client_models = models
  client_routes = routes
  client_queries = queries
  source = render_contracts(client_models, client_routes, client_queries)
  output = subprocess.run([str(formatter), '--parser', 'typescript'], input=source, cwd=ROOT / 'aio-life-front', text=True, check=True, capture_output=True).stdout
  # Use the same formatting rules as checked-in API code without mutating files.
  lint = subprocess.run([str(ROOT/'aio-life-front/node_modules/.bin/eslint'), '--stdin', '--stdin-filename', 'apps/web-antd/src/api/payload.ts', '--fix-dry-run', '--format', 'json'], input=output, cwd=ROOT/'aio-life-front', text=True, check=True, capture_output=True)
  output = json.loads(lint.stdout)[0].get('output', output)
  if not dest.exists() or dest.read_text() != output:
   changed.append(str(dest.relative_to(ROOT)))
   if not args.check: dest.write_text(output)
 print(f'{len(models)} request models, {len(response_models)} response models, {response_routes} typed responses, {len(routes)} body routes, {len(queries)} GET routes')
 if args.check and changed:
  raise SystemExit('Contract drift: ' + ', '.join(changed))
 print('Contracts match backend.' if args.check else 'Contracts generated.')


if __name__ == "__main__":
 main()
