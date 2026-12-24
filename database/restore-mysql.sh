#!/bin/sh
# Runs inside the mysql container. Replaces the graphmart tables with the export.
set -e
export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
mysql -uroot --default-character-set=utf8mb4 < /dump/mysql/graphmart.sql > /dev/null
mysql -uroot graphmart -e 'SELECT "users" AS t, COUNT(*) AS n FROM users UNION ALL SELECT "products", COUNT(*) FROM products UNION ALL SELECT "orders", COUNT(*) FROM orders UNION ALL SELECT "order_items", COUNT(*) FROM order_items UNION ALL SELECT "reviews", COUNT(*) FROM reviews UNION ALL SELECT "follows", COUNT(*) FROM follows'
