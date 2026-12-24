<script setup lang="ts">
definePageMeta({ layout: 'admin' })
import { LECTURE_PLAN } from '~/utils/lecture-plan'

const lectureTabs = LECTURE_PLAN.map((item) => ({ label: `Class ${item.number}`, value: String(item.number) }))
const selected = ref('1')
const checked = ref<Record<string, boolean>>({})
// Destructured so the template reads the values: refs inside a plain object stay wrapped there.
const { display, running, start, pause, reset } = usePresentationTimer()
const lecture = computed(() => LECTURE_PLAN.find((item) => String(item.number) === selected.value) ?? LECTURE_PLAN[0]!)
const totalMinutes = computed(() => lecture.value.steps.reduce((total, step) => total + step.minutes, 0))
const completed = computed(() => lecture.value.steps.filter((step) => checked.value[step.id]).length)
const remainingMinutes = computed(() =>
  lecture.value.steps.reduce((total, step) => total + (checked.value[step.id] ? 0 : step.minutes), 0),
)
watch(selected, reset)
</script>

<template>
  <div class="space-y-6">
    <AdminPageHeader title="Lecture plan" description="The steps of each class, with a timer.">
      <template #actions>
        <div class="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-2">
          <span class="text-3xl font-semibold tabular-nums" role="timer" aria-live="off">{{ display }}</span>
          <UiButton @click="running ? pause() : start()">{{ running ? 'Pause' : 'Start' }}</UiButton>
          <UiButton variant="outline" @click="reset">Reset</UiButton>
        </div>
      </template>
    </AdminPageHeader>

    <UiTabs v-model="selected" :items="lectureTabs" aria-label="Class">
      <template v-for="tab in lectureTabs" :key="tab.value" #[tab.value]>
        <AdminCard :title="lecture.title" :note="`${lecture.focus} ${totalMinutes} minutes.`">
          <template #aside>
            <span class="text-sm text-ink-muted tabular-nums">
              {{ completed }} of {{ lecture.steps.length }} done, {{ remainingMinutes }} min left
            </span>
          </template>
          <ol class="divide-y divide-line border-t border-line">
            <li v-for="step in lecture.steps" :key="step.id" class="flex gap-3 py-4 text-sm sm:gap-4">
              <UiCheckbox v-model="checked[step.id]" class="mt-0.5" :aria-label="`Done: ${step.title}`" />
              <div class="grid min-w-0 grow gap-x-4 gap-y-1 sm:grid-cols-[3.5rem_minmax(0,1fr)]">
                <span class="text-ink-muted tabular-nums">{{ step.minutes }} min</span>
                <div class="space-y-2" :class="checked[step.id] ? 'opacity-55' : ''">
                  <h3 class="font-semibold">{{ step.title }}</h3>
                  <p>Say: {{ step.say }}</p>
                  <p class="text-ink-muted">Show: {{ step.show }}</p>
                  <p class="flex flex-wrap gap-2">
                    <UiButton v-for="item in step.links" :key="item.to" :to="item.to" variant="outline" size="sm">
                      {{ item.label }}
                    </UiButton>
                  </p>
                </div>
              </div>
            </li>
          </ol>
        </AdminCard>
      </template>
    </UiTabs>
  </div>
</template>
