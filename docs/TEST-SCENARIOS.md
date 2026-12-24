# Test scenarios

Each scenario has an action in the app and a place to see what it changed. The numbers are for the
data in `database/` right after an import, with the scenarios run in this order.

| #   | Scenario                                                                  | Shows                        |
| --- | ------------------------------------------------------------------------- | ---------------------------- |
| 1   | [Search with and without an index](#1-search-with-and-without-an-index)   | compound index               |
| 2   | [One order, two databases](#2-one-order-two-databases)                    | embedded items, outbox       |
| 3   | [An old order keeps its price](#3-an-old-order-keeps-its-price)           | copied values in a document  |
| 4   | [A failed order changes nothing](#4-a-failed-order-changes-nothing)       | transaction                  |
| 5   | [Follow someone](#5-follow-someone)                                       | traversal, 1 to 3 steps      |
| 6   | [One relationship shortens a chain](#6-one-relationship-shortens-a-chain) | shortest path                |
| 7   | [A shared card joins a group](#7-a-shared-card-joins-a-group)             | shared nodes                 |
| 8   | [A review updates the product](#8-a-review-updates-the-product)           | update pipeline              |
| 9   | [A new product field](#9-a-new-product-field)                             | flexible documents, `$facet` |
| 10  | [MongoDB rejects bad data](#10-mongodb-rejects-bad-data)                  | schema validation            |
| 11  | [A slow road changes the delivery](#11-a-slow-road-changes-the-delivery)  | weighted paths               |
| 12  | [Neo4j is down](#12-neo4j-is-down)                                        | outbox retry                 |
| 13  | [Damage the graph and rebuild it](#13-damage-the-graph-and-rebuild-it)    | rebuilding a copy            |

## Before you start

1. Import the data ([database/README.md](../database/README.md)) and open the app at
   http://localhost:3000.
2. Open a MongoDB shell on the `graphmart` database (IntelliShell in Studio 3T, or the shell in
   Compass) and a Neo4j query window.
3. In the sidebar, under "Shopping as", search for Sara Marin and pick `#7`. Several users share
   that name.

To read the code behind an action, open **Data model** and use **From a click to a Cypher query**
for the request, Cypher and relationships it changes. For the exact queries a screen just ran,
press **How this works** on that page and open **Queries behind this screen**.

To start over, run this in the project folder. It deletes both databases and loads them again, which
takes about two minutes.

```powershell
bun run db:import --replace --only mongo,neo4j
```

New orders and reviews are not written to MySQL. Run the Comparisons pages for the class before
scenario 2, or their results can differ between databases.

## 1. Search with and without an index

This one only reads.

1. Open **Comparisons**, then **See the effect of the customer index**.
2. Under **Queries**, choose **MongoDB** and press **Show the query plan**.
3. Set **Use index (1=yes)** to `0` and press the button again.

| Query plan          | Use index 1             | Use index 0 |
| ------------------- | ----------------------- | ----------- |
| Documents examined  | 5                       | 8,000       |
| Index keys examined | 5                       | 0           |
| Indexes used        | `userId_1_createdAt_-1` | none        |

## 2. One order, two databases

Look first:

- **For you**: Aster Pro 14 Laptop is first in all three lists.
- **Orders**: Sara has 7 orders.

```js
db.products.findOne({ _id: 1 }, { name: 1, stock: 1 }) // stock 76
```

```cypher
MATCH (:User {id: 7})-[r:PURCHASED]->(:Product {id: 1}) RETURN r // no result
```

Then buy it. On **Products**, press **Add** beside Aster Pro 14 Laptop. In **Cart**, set the
quantity to 2, press **Check order**, then **Place order**. The total is €2,598.00.

What changed:

- **Orders** shows 8 orders. **Sync** shows an `order.placed` event marked Copied.
- The laptop is gone from all three lists on **For you**.

```js
db.products.findOne({ _id: 1 }, { name: 1, stock: 1 }) // stock 74
db.orders.findOne({ _id: 8001 }) // the items are inside the order
db.outbox.find().sort({ createdAt: -1 }).limit(1) // the event, with processedAt filled in
```

```cypher
MATCH (:User {id: 7})-[r:PURCHASED]->(:Product {id: 1}) RETURN r // orderId 8001, quantity 2
```

## 3. An old order keeps its price

```js
db.products.updateOne({ _id: 1 }, { $set: { priceCents: 99900 } })
```

Open http://localhost:3000/shop/1: the price is €999.00. **Orders** still shows 2 × Aster Pro 14
Laptop at €1,299.00, because the order stores its own copy of the name and price.

Undo:

```js
db.products.updateOne({ _id: 1 }, { $set: { priceCents: 129900 } })
```

## 4. A failed order changes nothing

Look first:

```js
db.products.find({ _id: { $in: [8, 29] } }, { name: 1, stock: 1 }) // stock 31 and 3
db.orders.countDocuments({ userId: 7 }) // 8
```

1. Open http://localhost:3000/shop/8 and press **Add to cart**.
2. Open http://localhost:3000/shop/29 and press **Add to cart**.
3. In **Cart**, set the quantity of Orion Everyday Processor 129 to 4. Only 3 are in stock.
4. Press **Check order**, then **Place order**.

The app answers "Insufficient stock for product 29". Run the two queries again: the stock is still
31 and 3, and there are still 8 orders. The app had already reserved product 8 when product 29
failed. On a replica set the transaction is cancelled. On a single server the app puts the stock
back itself.

Afterwards, set both quantities in the cart to 0.

## 5. Follow someone

Look first:

- **People**: Sara has 0 followers and follows 10. Liam Petrovic is the first suggestion, with 2 in
  common.
- **People**, tab **Network**: 10 people one step away, 71 at two steps, 438 at three.
- http://localhost:3000/shop/1: 35 people in her network bought the laptop.
- **For you**, first list: includes Atlas Everyday Headphone 107.

On the **Suggestions** tab press **Follow** beside Liam Petrovic, then reload the page.

| Value                               | Before | After |
| ----------------------------------- | ------ | ----- |
| Sara follows                        | 10     | 11    |
| One step away                       | 10     | 11    |
| Two steps away                      | 71     | 77    |
| Three steps away                    | 438    | 473   |
| Buyers of the laptop in her network | 35     | 38    |

Liam is no longer suggested. In the first list on **For you**, Evergreen Compact Lighting 104
replaces Atlas Everyday Headphone 107. Follows are stored only in Neo4j:

```cypher
MATCH (:User {id: 7})-[r:FOLLOWS]->(u:User {id: 452}) RETURN u.name, r.since
```

Undo:

```cypher
MATCH (:User {id: 7})-[r:FOLLOWS]->(:User {id: 452}) DELETE r
```

## 6. One relationship shortens a chain

Open **People**, tab **Connect two people**, from user 1 to user 50. The shortest chain has 4 steps:
Liam Petrovic, Ivan Horvat, Marko Jovanovic, David Nikolic, Sofia Bauer. The graph can also draw
longer chains; the line of names above it is the shortest.

```cypher
MATCH (a:User {id: 1}), (b:User {id: 4})
CREATE (a)-[:FOLLOWS {since: datetime()}]->(b)
```

Reload. The chain has 2 steps: Liam Petrovic, David Nikolic, Sofia Bauer.

Undo:

```cypher
MATCH (:User {id: 1})-[r:FOLLOWS]->(:User {id: 4}) DELETE r
```

## 7. A shared card joins a group

**Fraud review** lists one group of 6 accounts.

1. As Sara, press **Add** beside Nova Studio Charger 103 on **Products**.
2. In **Cart**, tick **Demo: use a card and device from a fraud ring** and press **Check order**.
3. The check says several accounts share these details, with a risk score of 100. The card and the
   device are each used by 6 other accounts.
4. Press **Place order**.

Reload **Fraud review**. The group has 7 accounts and includes Sara Marin. Press **Review** to see
how they connect.

```cypher
MATCH (u:User)-[:PAID_WITH]->(:Card {fingerprint: 'card-ring-shared'})
RETURN u.id, u.name ORDER BY u.id // 7 rows
```

Undo, if you want the group of 6 back:

```cypher
MATCH (:User {id: 7})-[r:PAID_WITH|USED_DEVICE]->(x)
WHERE x.fingerprint = 'card-ring-shared' OR x.id = 'device-ring-01'
DELETE r
```

The order stays in MongoDB, so scenario 13 adds these two relationships again.

## 8. A review updates the product

Open http://localhost:3000/shop/1. It says "Rated 4.1 from 208 reviews".

```js
db.products.findOne({ _id: 1 }, { ratingSummary: 1 }) // count 208, sum 850, avg 4.087
```

Press **Write a review**, choose 1 out of 5, fill in the text and save.

The page shows the review and 209 reviews. The rounded rating stays 4.1.

```js
db.products.findOne({ _id: 1 }, { ratingSummary: 1 }) // count 209, sum 851, avg 4.072
```

```cypher
MATCH (:User {id: 7})-[r:RATED]->(:Product {id: 1}) RETURN r.rating // 1
```

## 9. A new product field

Open http://localhost:3000/shop?categoryId=3. There are 126 laptops, with filters for colour,
memory, storage and Wi-Fi 6.

```js
db.products.updateOne({ _id: 8 }, { $push: { attributes: { k: 'touchscreen', v: true } } })
```

Reload. A **Touchscreen** filter appears with "Yes (1)". Tick it to list that one laptop, and open
it to see the new line under Specifications. No table or code changed.

Undo:

```js
db.products.updateOne({ _id: 8 }, { $pull: { attributes: { k: 'touchscreen' } } })
```

## 10. MongoDB rejects bad data

Run each line. The first three answer "Document failed validation" and the last reports a duplicate
key. Nothing is saved.

```js
db.products.updateOne({ _id: 1 }, { $set: { priceCents: -5 } })
db.orders.updateOne({ _id: 1 }, { $set: { status: 'lost' } })
db.reviews.insertOne({ _id: 999999, productId: 1, userId: 7, rating: 6 })
db.products.updateOne({ _id: 2 }, { $set: { sku: db.products.findOne({ _id: 1 }).sku } })
```

## 11. A slow road changes the delivery

Open **Delivery**. It starts with Aster Pro 14 Laptop to Amsterdam. Then make the road from Berlin to
Amsterdam very slow and long:

```cypher
MATCH (:Warehouse {id: 9})-[r:ROUTE_TO]->(:Warehouse {id: 12})
SET r.distanceKm = 5000, r.durationMin = 5000
```

Reload.

| Value                 | Before                                 | After                                            |
| --------------------- | -------------------------------------- | ------------------------------------------------ |
| Ships from            | Berlin, 50 in stock                    | Milan, 96 in stock                               |
| Delivery route        | Berlin, Amsterdam: 1000 km, 900 min    | Milan, Paris, Amsterdam: 1360 km, 1270 min       |
| Fastest from Belgrade | via Novi Sad, Vienna, Berlin: 2040 min | via Novi Sad, Vienna, Budapest, Prague: 2170 min |

Undo:

```cypher
MATCH (:Warehouse {id: 9})-[r:ROUTE_TO]->(:Warehouse {id: 12})
SET r.distanceKm = 1000, r.durationMin = 900
```

## 12. Neo4j is down

1. Stop the instance in Neo4j Desktop.
2. As Sara, open http://localhost:3000/shop/8 and write a review with 5 out of 5. It saves. The
   parts of the page that read Neo4j show errors or stay empty.
3. Open **Sync**. **Waiting** is above 0, a connection error is shown and **Failed** stays 0.
4. Start the instance again and watch **Sync**. The events change to Copied, and their delay is
   roughly the time Neo4j was down.

```cypher
MATCH (:User {id: 7})-[r:RATED]->(:Product {id: 8}) RETURN r.rating // 5
```

You cannot place an order from the cart while Neo4j is down, because **Check order** reads it.

## 13. Damage the graph and rebuild it

Delete the purchase from scenario 2 in Neo4j only:

```cypher
MATCH (:User {id: 7})-[r:PURCHASED]->(:Product {id: 1}) DELETE r
```

1. On **Sync**, press **Compare counts**. `purchases` differs by 1.
2. **For you** suggests the laptop to Sara again.
3. On **Sync**, press **Rebuild Neo4j copy** and confirm. It took 12 seconds in testing.
4. Press **Compare counts** again. The counts match, and the laptop leaves the suggestions.

The rebuild recreates what comes from MongoDB. Follows and warehouse roads exist only in Neo4j, and
the rebuild leaves them as they are.
