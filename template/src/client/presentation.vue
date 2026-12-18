<script setup lang="ts">
import type { AppGlobalContext } from 'briefing-plugin-sdk'
import { createSyncGuard, documentSyncId } from 'briefing-plugin-sdk'
import { computed, inject, reactive } from 'vue'

import { pluginName } from '@/_types'

import './presentation.css'

const props = defineProps<{
  /** Set by the stage: one counter per open document */
  docId?: string
}>()

// Provided by Briefing; `npm run dev` provides a stand-in (development.vue)
const app = inject<AppGlobalContext>('app')

const t = (key: string) => app?.i18n.t(`${pluginName}.${key}`) ?? key

// Shared with everyone in the room, merged per field. Without a room (no
// `sync`) the counter is local.
const shared = app?.state.sync?.getMO(documentSyncId(pluginName, props.docId), { count: 0 })
// Anybody in the room can write the shared object: take only a whole number
// as `count` from the others, nothing else (see README, receive guards)
shared?.setReceiveGuard?.(
  createSyncGuard({
    count: { type: 'number', integer: true },
  }),
)
const counter = shared?.value ?? reactive({ count: 0 })

const step = app?.config[pluginName]?.step ?? 1

// In a moderated room only moderators and presenters change stage
// documents; everybody else sees them read-only. Missing (older hosts, no
// moderation) means allowed.
const canEdit = computed(() => app?.state.moderation?.canEdit ?? true)

function doIncrement() {
  if (canEdit.value) counter.count += step
}
</script>

<template>
  <div class="my-plugin">
    <p>{{ t('hint') }}</p>
    <div class="my-plugin-count">
      {{ counter.count }}
    </div>
    <button v-if="canEdit" type="button" class="my-plugin-button" @click="doIncrement">
      {{ t('increment') }}
    </button>
  </div>
</template>
