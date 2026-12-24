<script setup lang="ts">
definePageMeta({ layout: 'admin' })
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader
      title="Data model"
      description="The same shop as MySQL tables, MongoDB documents and a Neo4j graph."
    />
    <ModelLegacyTables />
    <ModelTargetModel />
    <LabActionWalkthrough />
    <ModelTraversalExamples />
    <LabStoreFit />
  </div>
</template>
