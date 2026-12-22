import { pubSubEngine } from '#graphql/pubsub.ts';
import type { PubSubEngine } from 'graphql-subscriptions';
import { createPublishDummyEventPubSub } from './publish-dummy-event.pubsub.ts';

const PubSubTrigger = {
  DUMMY_EVENT: 'Dummy - DUMMY',
} as const;

function createDummyPubSub(pubsub: PubSubEngine) {
  return {
    get Trigger() {
      return PubSubTrigger;
    },
    asyncIterableIterator: <T>(triggers: string | string[]) => pubsub.asyncIterableIterator<T>(triggers),
    publishDummyEvent: createPublishDummyEventPubSub(pubsub, PubSubTrigger.DUMMY_EVENT),
  };
}

export const dummyPubSub = createDummyPubSub(pubSubEngine);
