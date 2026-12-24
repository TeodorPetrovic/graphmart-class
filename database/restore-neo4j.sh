#!/bin/sh
# Runs inside the neo4j container. Replaces the whole graph with the export.
set -e
run() { cypher-shell -u neo4j -p "${NEO4J_AUTH#neo4j/}" "$@"; }
echo 'Deleting the old graph...'
run 'MATCH (n) CALL { WITH n DETACH DELETE n } IN TRANSACTIONS OF 1000 ROWS;'
echo 'Loading the export (can take a minute or two)...'
run -f /dump/neo4j/graphmart.cypher > /dev/null
run 'MATCH (n) RETURN count(n) AS nodes;'
run 'MATCH ()-[r]->() RETURN count(r) AS relationships;'
