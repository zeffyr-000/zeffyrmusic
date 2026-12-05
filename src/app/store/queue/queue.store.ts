import { computed } from '@angular/core';
import { signalStore, withState, withMethods, withComputed, patchState } from '@ngrx/signals';
import { initialQueueState } from './queue.models';
import { Video } from '../../models/video.model';
import { withSsrSafety } from '../features/with-ssr-safety';
import { shuffleArray } from '../../utils';

/**
 * QueueStore - Playback queue management
 *
 * Manages video list, current position, shuffle and navigation.
 */
export const QueueStore = signalStore(
  { providedIn: 'root' },

  withState(initialQueueState),
  withSsrSafety(),

  withComputed(state => ({
    currentVideo: computed(() => {
      const items = state.items();
      const index = state.currentIndex();
      const tabIndex = state.tabIndex();

      if (items.length === 0 || tabIndex.length === 0) {
        return null;
      }

      const actualIndex = tabIndex[index];
      return items[actualIndex] ?? null;
    }),

    currentKey: computed(() => {
      const items = state.items();
      const index = state.currentIndex();
      const tabIndex = state.tabIndex();

      if (items.length === 0 || tabIndex.length === 0) {
        return '';
      }

      const actualIndex = tabIndex[index];
      return items[actualIndex]?.key ?? '';
    }),

    currentTitle: computed(() => {
      const items = state.items();
      const index = state.currentIndex();
      const tabIndex = state.tabIndex();

      if (items.length === 0 || tabIndex.length === 0) {
        return '';
      }

      const actualIndex = tabIndex[index];
      return items[actualIndex]?.titre ?? '';
    }),

    currentArtist: computed(() => {
      const items = state.items();
      const index = state.currentIndex();
      const tabIndex = state.tabIndex();

      if (items.length === 0 || tabIndex.length === 0) {
        return '';
      }

      const actualIndex = tabIndex[index];
      return items[actualIndex]?.artiste ?? '';
    }),

    hasItems: computed(() => state.items().length > 0),
    itemCount: computed(() => state.items().length),
    hasPrevious: computed(() => state.currentIndex() > 0),

    hasNext: computed(() => {
      const index = state.currentIndex();
      const tabIndex = state.tabIndex();
      return index < tabIndex.length - 1;
    }),

    currentPosition: computed(() => state.currentIndex() + 1),

    orderedItems: computed(() => {
      const items = state.items();
      const tabIndex = state.tabIndex();
      return tabIndex.map(i => items[i]).filter(Boolean);
    }),
  })),

  withMethods(store => {
    return {
      setQueue(
        items: Video[],
        sourcePlaylistId: string | null = null,
        sourceTopChartsId: string | null = null,
        sourceThematique: string | null = null
      ): void {
        const tabIndex = items.map((_, i) => i);

        patchState(store, {
          items,
          currentIndex: 0,
          tabIndex: store.isShuffled() ? shuffleArray(tabIndex) : tabIndex,
          tabIndexOriginal: tabIndex,
          sourcePlaylistId,
          sourceTopChartsId,
          sourceThematique,
        });
      },

      addToQueue(videos: Video[]): void {
        const currentItems = store.items();
        const currentTabIndex = store.tabIndex();
        const currentTabIndexOriginal = store.tabIndexOriginal();

        const startIndex = currentItems.length;
        const newItems = [...currentItems, ...videos];
        const newIndexes = videos.map((_, i) => startIndex + i);

        const newTabIndex = [...currentTabIndex, ...newIndexes];
        const newTabIndexOriginal = [...currentTabIndexOriginal, ...newIndexes];

        patchState(store, {
          items: newItems,
          tabIndex: store.isShuffled() ? shuffleArray(newTabIndex) : newTabIndex,
          tabIndexOriginal: newTabIndexOriginal,
        });
      },

      addAfterCurrent(video: Video): void {
        const currentItems = store.items();
        const currentPos = store.currentIndex();
        const currentTabIndex = store.tabIndex();
        const currentTabIndexOriginal = store.tabIndexOriginal();

        // If queue is empty, just set as first item
        if (currentItems.length === 0) {
          patchState(store, { items: [video], tabIndex: [0], tabIndexOriginal: [0] });
          return;
        }

        // Physical position in items[] right after the current track
        const currentItemIndex = currentTabIndex[currentPos] ?? currentItems.length - 1;
        const insertAt = currentItemIndex + 1;

        // Insert physically into items[]
        const newItems = [
          ...currentItems.slice(0, insertAt),
          video,
          ...currentItems.slice(insertAt),
        ];

        // All tabIndex references >= insertAt must be shifted by +1
        const newTabIndex = currentTabIndex.map(i => (i >= insertAt ? i + 1 : i));
        newTabIndex.splice(currentPos + 1, 0, insertAt);

        const newTabIndexOriginal = currentTabIndexOriginal.map(i => (i >= insertAt ? i + 1 : i));
        newTabIndexOriginal.push(insertAt);

        patchState(store, {
          items: newItems,
          tabIndex: newTabIndex,
          tabIndexOriginal: newTabIndexOriginal,
        });
      },

      removeFromQueue(index: number): void {
        const currentItems = store.items();
        const currentIndex = store.currentIndex();

        if (index < 0 || index >= currentItems.length) return;

        const newItems = currentItems.filter((_, i) => i !== index);
        const newTabIndex = store
          .tabIndex()
          .filter(i => i !== index)
          .map(i => (i > index ? i - 1 : i));
        const newTabIndexOriginal = store
          .tabIndexOriginal()
          .filter(i => i !== index)
          .map(i => (i > index ? i - 1 : i));

        let newCurrentIndex = currentIndex;
        if (index < currentIndex) {
          newCurrentIndex = currentIndex - 1;
        } else if (index === currentIndex && currentIndex >= newItems.length) {
          newCurrentIndex = Math.max(0, newItems.length - 1);
        }

        patchState(store, {
          items: newItems,
          currentIndex: newCurrentIndex,
          tabIndex: newTabIndex,
          tabIndexOriginal: newTabIndexOriginal,
        });
      },

      goToIndex(index: number): void {
        const tabIndex = store.tabIndex();
        if (index >= 0 && index < tabIndex.length) {
          patchState(store, { currentIndex: index });
        }
      },

      next(): boolean {
        const currentIndex = store.currentIndex();
        const tabIndex = store.tabIndex();

        if (currentIndex < tabIndex.length - 1) {
          patchState(store, { currentIndex: currentIndex + 1 });
          return true;
        }
        return false;
      },

      previous(): boolean {
        const currentIndex = store.currentIndex();

        if (currentIndex > 0) {
          patchState(store, { currentIndex: currentIndex - 1 });
          return true;
        }
        return false;
      },

      toggleShuffle(): boolean {
        const isShuffled = !store.isShuffled();

        if (isShuffled) {
          const currentActualIndex = store.tabIndex()[store.currentIndex()];
          const otherIndexes = store.tabIndexOriginal().filter(i => i !== currentActualIndex);
          const shuffledOthers = shuffleArray(otherIndexes);

          patchState(store, {
            isShuffled: true,
            tabIndex: [currentActualIndex, ...shuffledOthers],
            currentIndex: 0,
          });
        } else {
          const currentActualIndex = store.tabIndex()[store.currentIndex()];
          const newCurrentIndex = store.tabIndexOriginal().indexOf(currentActualIndex);

          patchState(store, {
            isShuffled: false,
            tabIndex: [...store.tabIndexOriginal()],
            currentIndex: Math.max(0, newCurrentIndex),
          });
        }

        return isShuffled;
      },

      setShuffle(isShuffled: boolean): void {
        if (isShuffled !== store.isShuffled()) {
          this.toggleShuffle();
        }
      },

      clear(): void {
        patchState(store, initialQueueState);
      },

      setSource(
        playlistId: string | null,
        topChartsId: string | null = null,
        thematique: string | null = null
      ): void {
        patchState(store, {
          sourcePlaylistId: playlistId,
          sourceTopChartsId: topChartsId,
          sourceThematique: thematique,
        });
      },
    };
  })
);
