-- 目标第五版方案评审，2026-12-19。仅演算候选规则，不访问业务表。
-- 直接在 PostgreSQL 18 运行。期望每行 ok 为 true，actual 与 expected 相等。
WITH
-- 周一读 25、15 分钟，周二读 10、20 分钟，周三读 30 分钟。
-- 同时混入其他用户、删除记录、其他分类、区间外的记录。
time_rows(user_id, is_deleted, category_id, d, start_minute, end_minute) AS (
    VALUES
        (1, 0, 10, DATE '2026-12-14', 480, 504),
        (1, 0, 10, DATE '2026-12-14', 600, 614),
        (1, 0, 10, DATE '2026-12-15', 480, 489),
        (1, 0, 10, DATE '2026-12-15', 600, 619),
        (1, 0, 10, DATE '2026-12-16', 480, 509),
        (2, 0, 10, DATE '2026-12-17', 480, 539),
        (1, 1, 10, DATE '2026-12-18', 480, 539),
        (1, 0, 99, DATE '2026-12-19', 480, 539),
        (1, 0, 10, DATE '2026-12-21', 480, 539)
),
eligible AS (
    SELECT d, end_minute - start_minute + 1 AS minutes
    FROM time_rows
    WHERE user_id = 1 AND is_deleted = 0 AND category_id = 10
      AND d >= DATE '2026-12-14' AND d < DATE '2026-12-21'
),
daily AS (
    SELECT d, SUM(minutes) AS total, MAX(minutes) AS best,
           SUM(minutes) FILTER (WHERE minutes >= 20) AS qualified_total
    FROM eligible GROUP BY d
),
weekly AS (
    SELECT DATE_TRUNC('week', d::timestamp)::date AS week_start,
           COUNT(*) FILTER (WHERE total >= 30) AS days_passed
    FROM daily GROUP BY 1
),
-- 三条记录集中在一天，按天去重后只有一天。
one_day(d) AS (
    VALUES (DATE '2026-12-14'), (DATE '2026-12-14'), (DATE '2026-12-14')
),
-- 两个月的工资和奖金。不同目标在同一组原始收入上执行。
income_rows(user_id, is_deleted, d, income_type_id, gross_amount) AS (
    VALUES
        (1, 0, DATE '2026-11-04', 11, 16000.00),
        (1, 0, DATE '2026-12-03', 11, 13000.06),
        (1, 0, DATE '2026-12-19', 12,  4999.94),
        (1, 1, DATE '2026-12-19', 11, 10000.00),
        (2, 0, DATE '2026-12-19', 11, 20000.00)
),
monthly AS (
    SELECT DATE_TRUNC('month', d::timestamp)::date AS m, SUM(gross_amount) AS all_income,
           SUM(gross_amount) FILTER (WHERE income_type_id = 11) AS salary
    FROM income_rows
    WHERE user_id = 1 AND is_deleted = 0 AND d >= DATE '2026-01-01' AND d < DATE '2027-01-01'
    GROUP BY 1
),
-- 同一部影片看两次只计一部，未看完和未入榜的作品都不计入。
watched(work_id, status) AS (
    VALUES (101, 'completed'), (101, 'completed'), (102, 'in_progress'), (103, 'completed')
),
ranking(work_id) AS (VALUES (101), (102)),
cases(name, actual, expected) AS (
    VALUES
        ('01 valid minutes', (SELECT SUM(minutes) FROM eligible), 100),
        ('02 days by sum', (SELECT COUNT(*) FROM daily WHERE total >= 30), 3),
        ('03 days by single session', (SELECT COUNT(*) FROM daily WHERE best >= 30), 1),
        ('04 days excluding short sessions', (SELECT COUNT(*) FROM daily WHERE qualified_total >= 30), 1),
        ('05 Tuesday eligible minutes', (SELECT qualified_total FROM daily WHERE d = DATE '2026-12-15'), 20),
        ('06 weeks with three qualifying days', (SELECT COUNT(*) FROM weekly WHERE days_passed >= 3), 1),
        ('07 three rows', (SELECT COUNT(*) FROM one_day), 3),
        ('08 one distinct date', (SELECT COUNT(DISTINCT d) FROM one_day), 1),
        ('09 highest monthly income', (SELECT MAX(all_income) FROM monthly), 18000),
        ('10 highest monthly salary', (SELECT MAX(salary) FROM monthly), 16000),
        ('11 months at least 18000', (SELECT COUNT(*) FROM monthly WHERE all_income >= 18000), 1),
        ('12 months above 18000', (SELECT COUNT(*) FROM monthly WHERE all_income > 18000), 0),
        ('13 ranked works', (SELECT COUNT(DISTINCT w.work_id) FROM watched w
                             JOIN ranking r USING (work_id) WHERE w.status = 'completed'), 1),
        ('14 empty maximum is unknown', (SELECT (MAX(minutes) IS NULL)::int FROM eligible WHERE false), 1),
        ('15 before the target', LEAST(99, ROUND(199::numeric / 200 * 100)), 99)
)
SELECT name, actual, expected, actual IS NOT DISTINCT FROM expected AS ok
FROM cases ORDER BY name;
