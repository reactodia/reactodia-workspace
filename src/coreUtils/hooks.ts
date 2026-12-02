import * as React from 'react';
import { useSyncExternalStore } from 'use-sync-external-store/shim';

import type { Events } from './events';

/**
 * Represents an event store which can be subscribed to listen its changes.
 *
 * This store exactly the same as accepted by
 * [React.useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore) hook.
 */
export type SyncStore = (onChange: () => void) => (() => void);

/**
 * Subscribes to a value which changes are tracked by the specified event.
 *
 * @param events an observable object to subscribe with the result store
 * @param key event type from the `events` to subscribe with the result store
 * @param getSnapshot a function to get a snapshot of an observed property state
 * @param deps hook dependency list to re-subscribe to the store on changes
 * @category Hooks
 * @see {@link useEventStore}
 * @see {@link useSyncStore}
 */
export function useObservedProperty<E, K extends keyof E, R>(
    events: Events<E>,
    key: K,
    getSnapshot: () => R,
    deps?: React.DependencyList
): R {
    const subscribe = useEventStore(events, key, deps);
    return useSyncStore(subscribe, getSnapshot);
}

const NEVER_SYNC_STORE_DISPOSE = (): void => {};
const NEVER_SYNC_STORE: SyncStore = () => NEVER_SYNC_STORE_DISPOSE;

/**
 * An event store that never triggers any change.
 *
 * @category Utility
 */
export function neverSyncStore(): SyncStore {
    return NEVER_SYNC_STORE;
}

/**
 * Creates an event store which changes when an event triggers with the specified event type.
 *
 * @param events an observable object to subscribe with the result store
 * @param key event type from the `events` to subscribe with the result store
 * @param deps hook dependency list to re-subscribe to the store on changes
 * @category Hooks
 */
export function useEventStore<E, K extends keyof E>(
    events: Events<E> | undefined,
    key: K,
    deps?: React.DependencyList
): SyncStore {
    return React.useCallback((onStoreChange: () => void) => {
        if (events) {
            events.on(key, onStoreChange);
            return () => events.off(key, onStoreChange);
        } else {
            return NEVER_SYNC_STORE_DISPOSE;
        }
    // oxlint-disable-next-line react/use-memo react-hooks/exhaustive-deps
    }, deps ? [events, key, ...deps] : [events, key]);
}

/**
 * Transforms event store in a way that the result store debounces the changes
 * until the next rendered frame via
 * [requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame).
 *
 * @category Hooks
 */
export function useFrameDebouncedStore(subscribe: SyncStore): SyncStore {
    return React.useCallback<SyncStore>(onChange => {
        let scheduled: number | undefined;
        const onFrame = () => {
            scheduled = undefined;
            onChange();
        };
        const dispose = subscribe(() => {
            if (scheduled === undefined) {
                scheduled = requestAnimationFrame(onFrame);
            }
        });
        return () => {
            if (scheduled !== undefined) {
                cancelAnimationFrame(scheduled);
            }
            dispose();
        };
    }, [subscribe]);
}

/**
 * Same as [React.useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore)
 * with a support shim for lower React versions.
 *
 * @category Hooks
 */
export function useSyncStore<R>(subscribe: SyncStore, getSnapshot: () => R): R {
    return useSyncExternalStore(subscribe, getSnapshot);
}

/**
 * Same as [React.useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore)
 * with custom equality comparison for snapshot values.
 * 
 * Update will be skipped unless `equalResults()` called with previous and
 * current snapshot returns `false`.
 *
 * @category Hooks
 */
export function useSyncStoreWithComparator<R>(
    subscribe: SyncStore,
    getSnapshot: () => R,
    equalResults: (a: R, b: R) => boolean
) {
    const lastSnapshot = React.useRef<[R]>(undefined);
    return useSyncExternalStore(
        subscribe,
        () => {
            const result = getSnapshot();
            if (lastSnapshot.current) {
                const [lastResult] = lastSnapshot.current;
                if (equalResults(lastResult, result)) {
                    return lastResult;
                }
            }
            lastSnapshot.current = [result];
            return result;
        }
    );
}

/**
 * Result from {@link useAsync} hook.
 */
export interface UseAsyncResult<T> {
    /**
     * The last successfully loaded value.
     *
     * (Does not reset on error or when reloading is in progress.)
     */
    readonly data: T | undefined;
    /**
     * Load operation status.
     */
    readonly status: 'loading' | 'error' | 'completed';
    /**
     * Load operation error.
     */
    readonly error?: unknown;
}

/**
 * Asynchronously loads a value by specified `load` function for an `input` dependencies.
 *
 * Reloads the result when an `input` dependency array changes (shallow equality). 
 *
 * @category Hooks
 */
export function useAsync<const I extends React.DependencyList, T>(params: {
    /**
     * Input dependecies to load a value, compared with shallow array comparison.
     */
    input: I;
    /**
     * Callback to asynchronously load a value.
     *
     * Does not need to have stable identity, the latest provided callback
     * will be used on load. To reload a value on a callback change, it can
     * be added to the `input`.
     *
     * @param input provided input
     * @param options load operation options
     * @returns a promise with load result or `undefined` to cancel load operation
     *    while keeping the last result (`data` or `error`)
     */
    load: (input: I, options: { signal: AbortSignal }) => Promise<T> | undefined;
}): UseAsyncResult<T> {
    const {input, load} = params;
    const latestLoad = useLatest(load);
    const [result, setResult] = React.useState<UseAsyncResult<T>>({
        data: undefined,
        status: 'loading',
    });
    React.useEffect(() => {
        const controller = new AbortController();
        const signal = controller.signal;
        const task = latestLoad.current(input, {signal});
        if (task) {
            setResult(previous => ({...previous, status: 'loading', error: undefined}));
            task.then(
                data => {
                    if (!signal.aborted) {
                        setResult({data, status: 'completed', error: undefined});
                    }
                },
                error => {
                    if (!signal.aborted) {
                        setResult(previous => ({...previous, status: 'error', error}));
                    }
                }
            );
        } else {
            setResult(previous => ({
                ...previous,
                status: previous.status === 'loading' ? 'completed' : previous.status,
            }));
        }
        return () => controller.abort();
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, [...input, latestLoad]);
    return result;
}

export function useLatest<T>(value: T): { readonly current: T } {
    const ref = React.useRef<T>(value);
    React.useEffect(() => {
        ref.current = value;
    });
    return ref;
}

export function useCombinedRef<T>(
    refA: React.Ref<T> | undefined,
    refB: React.Ref<T> | undefined
): React.RefCallback<T> {
    return React.useCallback((value: T) => {
        if (refA) {
            if (typeof refA === 'function') {
                refA(value);
            } else {
                // oxlint-disable-next-line react/immutability
                (refA as React.MutableRefObject<T>).current = value;
            }
        }

        if (refB) {
            if (typeof refB === 'function') {
                refB(value);
            } else {
                // oxlint-disable-next-line react/immutability
                (refB as React.MutableRefObject<T>).current = value;
            }
        }
    }, [refA, refB]);
}
