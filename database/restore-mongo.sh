#!/bin/sh
# Runs inside the mongo container. Replaces the graphmart database with the export.
set -e
mongosh --quiet graphmart --eval 'db.dropDatabase()' > /dev/null
mongorestore --quiet --gzip --archive=/dump/mongodb/graphmart.agz
mongosh --quiet graphmart --eval 'for (const n of ["users", "products", "orders", "reviews", "product_views", "categories", "warehouses"]) print(n + ": " + db[n].countDocuments())'
