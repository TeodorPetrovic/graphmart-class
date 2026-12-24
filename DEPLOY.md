# GraphMart on a classroom machine

Two routes: **Windows with databases you already installed** (below), or **Docker** (further down).

## Windows, no Docker

### What you need

| Program | Version                          | Notes                                                |
| ------- | -------------------------------- | ---------------------------------------------------- |
| MongoDB | 7.0 or 8.x                       | A normal single server is enough. No replica set.    |
| Neo4j   | 5.23 or newer (tested with 5.26) | No plugins: APOC and GDS are not used.               |
| MySQL   | 8.0 or newer (tested with 8.4)   | Only the performance comparison pages need it.       |
| Bun     | 1.x (tested with 1.5.0)          | Node is not needed. `winget install Oven-sh.Bun`     |
| Git     | any                              | To clone. You can also download the ZIP from GitHub. |

All three database servers must be running. The first `bun install` needs internet.

### 1. Get the app

In PowerShell:

```powershell
git clone https://github.com/TeodorPetrovic/graphmart-class.git
cd graphmart-class
bun install --frozen-lockfile
copy .env.example .env
notepad .env
```

In `.env`, set the MongoDB address and the Neo4j and MySQL passwords of your servers. If MongoDB
asks for a login:
`MONGO_URI=mongodb://USER:PASSWORD@127.0.0.1:27017/?authSource=admin&directConnection=true`

### 2. Import the dumps

**Importing replaces data.** Check what your servers already hold first.

#### MongoDB

File `database/mongodb/graphmart.agz`, database `graphmart`. In Studio 3T choose
**Import**, **BSON - mongodump archive**, and pick the file. Or, with
[MongoDB Database Tools](https://www.mongodb.com/try/download/database-tools):

```powershell
mongorestore --uri="mongodb://127.0.0.1:27017" --drop --gzip --archive=database\mongodb\graphmart.agz
```

`--drop` replaces the collections that are in the dump.

#### MySQL

File `database/mysql/graphmart.sql`, database `graphmart`. In Workbench:

1. To use the user from `.env.example`, open and run `database/mysql/create-database.sql` as root.
   Or put `MYSQL_USER=root` and your root password in `.env`.
2. **Server**, **Data Import**, **Import from Self-Contained File**, pick `graphmart.sql`, start.

It drops and recreates the GraphMart tables inside `graphmart`.

#### Neo4j

Load `database/neo4j/graphmart.cypher` into an empty database. Neo4j Community
has only one user database, so use a new instance (in Neo4j Desktop) or be sure you can delete what
is there. Start the instance, open a terminal in its folder and run (change both values):

```powershell
.\bin\cypher-shell.bat -u neo4j -p YOUR_PASSWORD -f C:\path\to\graphmart\database\neo4j\graphmart.cypher
```

The file is too large to paste into the query window. Loading takes a minute or two.

### 3. Check, build, run

Back in the `graphmart` folder:

```powershell
bun run db:check
bun run build
bun run start
```

`db:check` should print `OK` three times. MongoDB then says `single server`, which is fine: orders
are saved step by step and the Sync page polls instead of using a change stream. See `README.md` to
turn on a replica set.

Open http://localhost:3000. Leave the terminal open; Ctrl+C stops the app. If port 3000 is taken:
`$env:PORT=3001; bun run start`.

### Expected counts

| Database | Counts                                                                                 |
| -------- | -------------------------------------------------------------------------------------- |
| MongoDB  | users 2000, products 1000, orders 8000, reviews 5000, product_views about 30084        |
| MySQL    | users 2000, products 1000, orders 8000, order_items 19845, reviews 5000, follows 16087 |
| Neo4j    | 12761 nodes, 76603 relationships                                                       |

MongoDB deletes product views older than five years on its own, so that count can drop slightly.

## Docker (alternative)

Needs Docker Desktop (Windows, macOS) or Docker Engine with Compose v2, about 5 GB of disk and 8 GB
of RAM. The containers use their own ports (27117, 7787, 3317), so installed servers are not
touched. In PowerShell, not Git Bash:

```powershell
git clone https://github.com/TeodorPetrovic/graphmart-class.git
cd graphmart-class
copy .env.docker.example .env
docker compose up -d --wait
docker compose exec mongo sh /dump/restore-mongo.sh
docker compose exec mysql sh /dump/restore-mysql.sh
docker compose exec neo4j sh /dump/restore-neo4j.sh
bun install --frozen-lockfile
bun run db:check
bun run build
bun run start
```

Another day: `docker compose up -d --wait`, then `bun run start`. Run the three `restore` commands
again to put the original data back. `docker compose down -v` removes the databases and their data.

## If something fails

- **`db:check` cannot reach a database:** check that the Windows service or Neo4j instance is running
  and that the address and password in `.env` match.
- **A `$` in a password:** write it as `\$` in `.env`. Put the value in quotes if it contains `#`.
- **Neo4j import reports that a node already exists:** the database was not empty. Use a new one.
- `start-demo.cmd` belongs to the separate database copies described in `README.md`, not to the two
  routes here.

## Students on other machines

The app listens on the network, so others on it can open `http://<this-machine's-IP>:3000` if the
firewall allows. There is no login: anyone who can open it can place orders and change data.
