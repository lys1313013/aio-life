# 站点和独立 API 端口共用。上游仍收到完整查询参数和认证头。
location ^~ /api/life-footprints/tianditu/ {
    access_log /var/log/nginx/access.log tianditu_query;
    proxy_hide_header Cache-Control;
    add_header Cache-Control "no-store" always;
    proxy_pass http://$backend:45678;
}
