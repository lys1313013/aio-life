"""Regression checks for generated cross-client contracts (no formatter needed)."""
import importlib.util
from pathlib import Path
import tempfile
import unittest


SPEC = importlib.util.spec_from_file_location(
    "api_contracts", Path(__file__).with_name("generate-api-contracts.py")
)
contracts = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(contracts)


class ContractGenerationTest(unittest.TestCase):
    def test_formatted_mappings_preserve_paths_and_query_aliases(self):
        source = '''
@RequestMapping(
    produces = "application/json",
    path = "/membership")
class TestController {
    // @GetMapping("/comment")
    @GetMapping(
        params = {"active", "channel=web"},
        value = "/list-current-subscriptions",
        produces = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "query (subscriptions)", responses = {@ApiResponse(responseCode = "200")})
    public ApiResponse<PageResp<MembershipVO>> list(
        @RequestParam(
            required = false, defaultValue = "false", name = "includeCancelled")
        Boolean include,
        @CurrentUserId String userId) { return null; }

    @PostMapping(
        consumes = MediaType.APPLICATION_JSON_VALUE,
        path = "/create-with-reminder", /* ) */
        produces = "application/json")
    public ApiResponse<Void> create(
        @Valid @RequestBody MembershipCreateReq body) { return null; }
}
'''
        def extract(java):
            get, post = contracts.methods(java)
            return (
                get["verb"], get["path"], contracts.query_parameters(get["params"]),
                post["verb"], post["path"], contracts.request_body_type(post["params"])[2],
            )
        expected = (
            "GET", "/membership/list-current-subscriptions", ["includeCancelled"],
            "POST", "/membership/create-with-reminder", "MembershipCreateReq",
        )
        self.assertEqual(expected, extract(source))
        self.assertEqual(expected, extract(" ".join(source.replace('// @GetMapping("/comment")', '').split())))

    def test_path_arrays_constants_and_explicit_failure(self):
        source = '''
@RequestMapping("/root/")
class DemoController {
    static final String PATH = "/item/{id}";
    @GetMapping(value = {PATH, "recent"})
    public ApiResponse<Void> item() { return null; }
    @PostMapping
    public ApiResponse<Void> create() { return null; }
}
'''
        paths = [m["path"] for m in contracts.methods(source)]
        self.assertEqual(["/root/item/{id}", "/root/recent", "/root/"], paths)
        with self.assertRaisesRegex(ValueError, "Unsupported Spring mapping value"):
            contracts.methods(source.replace("{PATH,", "{UNRESOLVED,"))

    def test_real_controller_path_constants_resolve(self):
        self.assertIn("/auth/legal", contracts.queries)
        self.assertNotIn("", contracts.queries)
        self.assertFalse(any(not route["path"] for route in contracts.routes))
        for path, model in (
            ("/internal/query/access/evaluate", "QueryAccessModels_EvaluateRequest"),
            ("/internal/query/access/check-token", "QueryAccessModels_CheckTokenRequest"),
        ):
            self.assertIn(
                {"verb": "POST", "path": path, "model": model, "list": False},
                contracts.routes,
            )

    def test_optional_non_nullable_update_fields(self):
        generated = self.collect_fixture("UpdateFixture", """
public class UpdateFixture extends UpdateFields {
    @JsonSetter(nulls = Nulls.FAIL) private Boolean enabled;
    @JsonSetter(contentNulls = Nulls.FAIL) private List<String> ids;
    @Schema(requiredMode = Schema.RequiredMode.REQUIRED, nullable = true) private String configValue;
    private BigDecimal price;
}
""")
        self.assertIn("enabled?: boolean;", generated)
        self.assertIn("ids?: Array<string> | null;", generated)
        self.assertIn("configValue: string | null;", generated)
        self.assertIn("price?: number | string | null;", generated)
        self.assertNotIn("providedFields", generated)
        self.assertNotIn("UpdateFields", contracts.models)

    def test_query_includes_validated_collection_elements(self):
        self.assertEqual(
            ["categoryId", "keyword", "page", "pageSize", "season", "sort"],
            contracts.queries["/wardrobe/items"],
        )

    def test_explicit_request_parameters_use_binding_names_independent_of_type(self):
        self.assertEqual(["ids"], contracts.queries["/b-video/covers"])
        self.assertEqual(["latitude", "longitude"], contracts.queries["/life-footprints/map/reverse"])
        self.assertEqual(
            ["date", "labels", "status"],
            contracts.query_parameters("""
                @RequestParam LocalDate date,
                @RequestParam(name = "labels", required = false) List<@NotBlank String> names,
                @RequestParam("status") final ProgressStatusEnum state,
                @RequestHeader String grant, @CurrentUserId String userId,
                @PathVariable Long id, @CurrentToken String token, HttpServletResponse response
            """),
        )

    def test_query_params_binding_does_not_require_query_suffix(self):
        self.assertEqual(
            ["endDate", "startDate"], contracts.queries["/timeRecord/queryByDateRangeForAI"]
        )
        self.assertEqual(
            ["endDate", "page", "pageSize", "startDate"],
            contracts.query_parameters("@Valid @QueryParams CommonQuery< TimeWeekQuery > query"),
        )
        self.assertEqual([], contracts.query_parameters("TimeRecordDateRangeMcpReq req"))

    def test_unresolved_explicit_query_bindings_fail_instead_of_dropping_filters(self):
        for declaration in (
            "@QueryParams UnknownFilter filter",
            "@QueryParams CommonQuery<UnknownFilter> query",
            "@RequestParam Map<String, String> filters",
        ):
            with self.subTest(declaration=declaration):
                with self.assertRaisesRegex(ValueError, "UnknownFilter|Map"):
                    contracts.query_parameters(declaration)

    def test_export_download_grant_is_never_a_query_parameter(self):
        self.assertEqual([], contracts.queries["/me/data-exports/{id}/download"])

    def test_update_contract_presence_and_nullability(self):
        for name, field, required, nullable in (
            ("ExpenseCreateReq", "expenseDate", True, False),
            ("ExpenseCreateReq", "expenseTime", False, True),
            ("ExpenseUpdateReq", "expenseDate", False, False),
            ("ExpenseUpdateReq", "expenseTime", False, True),
            ("DeviceUpdateReq", "endDate", False, True),
            ("DeviceUpdateReq", "rating", False, False),
            ("UserUpdateReq", "nickname", False, False),
            ("TimeRecordUpdateReq", "exercises", False, True),
            ("TimeRecordExerciseReq", "exerciseCount", False, False),
            ("BankCardUpdateReq", "coverFileIds", True, False),
            ("BankCardUpdateReq", "tagIds", True, False),
            ("SystemConfigUpdateReq", "configValue", True, True),
        ):
            with self.subTest(model=name, field=field):
                self.assertEqual(
                    {"required": required, "nullable": nullable},
                    contracts.field_rules[name][field],
                )
                self.assertNotIn("providedFields", contracts.models[name])

    def collect_fixture(self, name, source):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        file = Path(folder.name) / f"{name}.java"
        file.write_text(source)
        contracts.files[name] = file
        contracts.models.pop(name, None)
        contracts.field_rules.pop(name, None)
        contracts.collect(name)
        return contracts.render_contracts(
            {name: contracts.models[name]}, [], {}
        )

    def test_required_fields_and_explicit_null_clearing_are_distinct(self):
        generated = self.collect_fixture("RequiredFixture", """
public class RequiredFixture {
    @NotNull
    @Schema(allowableValues = {"1", "2"})
    private Long id;
    @NotBlank(message = "必填") private String title;
    @NotEmpty private List<String> ids;
    private Long parentId;
    @Valid private List<@NotNull String> optionalItems;
    @NotNull private Integer count = 1;
    @NotNull(groups = Update.class) private String updateOnly;
}
""")
        for declaration in (
            "id: string;", "title: string;", "ids: Array<string>;",
            "parentId?: string | null;", "optionalItems?: Array<string> | null;",
            "count?: number;", "updateOnly?: string | null;",
        ):
            self.assertIn(declaration, generated)

    def test_record_component_constraints_survive_annotation_removal(self):
        generated = self.collect_fixture("RecordFixture", """
public record RecordFixture(
    @NotBlank(message = "标题,不能为空") String title,
    @NotNull Long id,
    List<@NotNull String> optionalItems
) {}
""")
        self.assertIn("title: string;", generated)
        self.assertIn("id: string;", generated)
        self.assertIn("optionalItems?: Array<string> | null;", generated)

    def test_inherited_request_constraints_and_query_fields(self):
        self.collect_fixture("ParentFixture", """
public class ParentFixture {
    @NotNull private Long id;
    private Integer page;
    private Integer pageSize;
}
""")
        generated = self.collect_fixture("ChildFixture", """
public class ChildFixture extends ParentFixture {
    private String keyword;
}
""")
        self.assertIn("id: string;", generated)
        self.assertEqual(
            ["id", "page", "pageSize", "keyword"], contracts.names("ChildFixture")
        )

    def test_real_required_update_and_nested_create_requests(self):
        self.assertEqual(
            {"required": True, "nullable": False},
            contracts.field_rules["GoalUpdateReq"]["id"],
        )
        self.assertTrue(contracts.field_rules["HomePinReq"]["isPinned"]["required"])
        self.assertEqual("string", contracts.ts_type(contracts.models["ExpenseCreateReq"]["expenseTime"]))
        self.assertFalse(contracts.field_rules["ExpenseCreateReq"]["newDevice"]["required"])
        self.assertTrue(contracts.field_rules["DeviceCreateReq"]["name"]["required"])
        self.assertFalse(contracts.field_rules["ThoughtSaveReq"]["remark"]["required"])
        self.assertTrue(contracts.field_rules["ThoughtSaveReq"]["content"]["required"])

    def test_validated_batch_request_is_not_dropped_from_allowlist(self):
        match = contracts.request_body_type(
            '@PathVariable Long id, @RequestBody @NotEmpty List<@Valid ExpenseCreateReq> requests'
        )
        self.assertEqual(("List<", "ExpenseCreateReq"), match.groups())
        match = contracts.request_body_type(
            '@RequestBody(required = false) @Valid GoalUpdateReq request'
        )
        self.assertEqual((None, "GoalUpdateReq"), match.groups())
        for path in ("/expense/saveBatch", "/timeTrackerCategory/reSort"):
            self.assertTrue(any(route["path"] == path and route["list"] for route in contracts.routes))

    def test_task_board_steps_and_versions(self):
        for model in ("TaskCreateReq", "TaskUpdateReq"):
            self.assertTrue(contracts.field_rules[model]["steps"]["required"])
            self.assertTrue(contracts.field_rules[model]["projectId"]["nullable"])
        for model in ("TaskUpdateReq", "TaskProjectUpdateReq", "TaskDeleteReq", "TaskStateReq"):
            self.assertTrue(contracts.field_rules[model]["version"]["required"])
        self.assertFalse(contracts.field_rules["TaskStepReq"]["id"]["required"])
        self.assertTrue(contracts.field_rules["TaskStepReq"]["isCompleted"]["required"])

    def test_response_payload_unwraps_envelopes(self):
        self.assertEqual("GoalVO", contracts.response_payload("ApiResponse<GoalVO>"))
        self.assertEqual("GoalVO", contracts.response_payload("ApiResponse<List<GoalVO>>"))
        self.assertEqual("GoalVO", contracts.response_payload("ApiResponse<PageResp<GoalVO>>"))
        self.assertEqual(
            "BankCardVO.Bank", contracts.response_payload("ApiResponse<BankCardVO.Bank>")
        )
        for ret in (
            "ApiResponse<Void>", "ApiResponse<Boolean>", "ApiResponse<String>",
            "ApiResponse<JsonNode>", "ApiResponse<ObjectNode>",
            "ApiResponse<Map<String, Object>>", "ApiResponse<List<Map<String, Object>>>",
            "SseEmitter", "void",
        ):
            self.assertIsNone(contracts.response_payload(ret), ret)

    def test_response_models_are_collected_from_controller_returns(self):
        self.assertIn("GoalVO", contracts.response_models)
        self.assertIn("WereadRecentVO", contracts.response_models)
        # Request-only models never leak into the response section.
        generated = contracts.render_responses()
        self.assertNotIn("export interface MovieCreateReq", generated)

    def test_documentation_page_uses_json_count_and_typed_items(self):
        generated = contracts.render_responses()
        page = generated.split("export interface DocumentationVO_OperationPage {", 1)[1].split("}", 1)[0]
        self.assertIn("total: number;", page)
        self.assertIn("items: Array<DocumentationVO_OperationSummary> | null;", page)

    def test_null_fields_follow_the_serialization_contract(self):
        generated = contracts.render_responses()
        # GoalVO declares @JsonInclude(NON_NULL): nulls are omitted, so fields are optional.
        self.assertIn("title?: string;", generated)
        self.assertIn("isPinned?: number;", generated)
        # Types without NON_NULL always include the key, null included.
        self.assertIn("bankName: string | null;", generated)
        # A component-level NON_NULL only affects that component.
        self.assertIn("deepLink?: string;", generated)
        self.assertIn("cover: string | null;", generated)

    def test_nested_response_declarations_are_emitted(self):
        generated = contracts.render_responses()
        self.assertIn("export interface WereadRecentVO_Book {", generated)
        self.assertIn("export interface BankCardVO_Tag {", generated)

    def test_structured_statistic_views_and_goal_cycle_contracts(self):
        for name in ("GoalCreateReq", "GoalUpdateReq", "GoalProgressPreviewReq"):
            self.assertEqual("StatisticMeasureReq", contracts.models[name]["viewMeasure"])
        self.assertEqual("StatisticMeasureVO", contracts.response_models["GoalVO"]["viewMeasure"])
        self.assertEqual("GoalCycleReq", contracts.models["GoalCreateReq"]["cycleRule"])
        self.assertEqual("GoalCycleReq", contracts.models["GoalUpdateReq"]["cycleRule"])
        self.assertEqual("List<GoalConditionReq>", contracts.models["GoalCycleReq"]["conditions"])
        self.assertEqual("StatisticMeasureReq", contracts.models["GoalConditionReq"]["measure"])
        self.assertEqual("List<StatisticFilterReq>", contracts.models["StatisticMeasureReq"]["filters"])
        self.assertNotIn("cycleLog", contracts.models["GoalUpdateReq"])
        self.assertNotIn("cycleLog", contracts.response_models["GoalVO"])
        self.assertEqual(["date"], contracts.queries["/goals/{id}/period"])
        self.assertEqual(["field"], contracts.queries["/statistics/views/{code}/options"])

    def test_clients_only_generate_canonical_pagination_names(self):
        for path in (
            "/tasks", "/tasks/projects", "/movie/page", "/read-record/page", "/message/page",
            "/message/admin/list", "/system/bank-card-covers/page",
            "/github/recent-commits",
        ):
            fields = contracts.queries[path]
            self.assertTrue({"page", "pageSize"}.issubset(fields), path)
            self.assertTrue({"current", "size", "get", "perPage"}.isdisjoint(fields), path)
        self.assertEqual(["cursor", "includeProgress", "pageSize"], contracts.queries["/weread/recent"])


if __name__ == "__main__":
    unittest.main()
