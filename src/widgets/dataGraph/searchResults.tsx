import * as React from 'react';

import {
    neverSyncStore, useEventStore, useFrameDebouncedStore, useSyncStore, useLatest,
} from '../../coreUtils/hooks';

import { ElementModel, ElementIri } from '../../data/model';
import { getAllPresentEntities } from '../../editor/dataDiagramModel';
import { useWorkspace } from '../../workspace/workspaceContext';

import { FocusGroup, useFocusGroupItem } from '../utility/focusGroup';

import { ListElementView, startDragElements } from './listElementView';

const CLASS_NAME = 'reactodia-search-results';

/**
 * Props for {@link SearchResults} component.
 *
 * @see {@link SearchResults}
 */
export interface SearchResultsProps {
    /**
     * List of entities to display.
     */
    items: ReadonlyArray<ElementModel>;
    /**
     * Set of selected entities from {@link items}.
     */
    selection: ReadonlySet<ElementIri>;
    /**
     * Handler to change a selected set of entities.
     */
    onSelectionChanged: (newSelection: ReadonlySet<ElementIri>) => void;
    /**
     * Whether to allow to select an entity from the list.
     *
     * **Default** is to disable an entity if it has been already placed on the canvas.
     */
    isItemDisabled?: (item: ElementModel) => boolean;
    /**
     * Text sub-string to highlight in the displayed entities.
     */
    highlightText?: string;
    /**
     * Whether to allow to drag entities from the list (e.g. onto the diagram canvas).
     *
     * @default true
     */
    useDragAndDrop?: boolean;
    /**
     * Whether to allow to select multiple items at the same time.
     * 
     * It is possible to select a range of items by holding `Shift` when
     * selecting another item to select all other items in-between as well.
     *
     * @default true
     */
    multiSelection?: boolean;
    /**
     * Additional components to render after the result items.
     */
    footer?: React.ReactNode;
}

/**
 * Utility component to display a list of selectable entities.
 *
 * @category Components
 */
export function SearchResults(props: SearchResultsProps) {
    const {
        items, selection, onSelectionChanged, isItemDisabled, highlightText,
        useDragAndDrop = true, multiSelection = true, footer,
    } = props;

    const computeIsItemDisabled = useIsItemDisabledWithDefault(isItemDisabled);
    const extendedItems = React.useMemo(() => items.map((data): ElementItem => ({
        data,
        active: !computeIsItemDisabled(data),
    })), [items, computeIsItemDisabled]);

    const latestItems = useLatest(items);
    const lastSelected = React.useRef<ElementModel>();

    const searchResultsContext = React.useMemo(
        (): SearchResultsContext => ({
            highlightText,
            useDragAndDrop,
            selection,
            onSetSelected: (item, select, e) => {
                if (select) {
                    if (multiSelection && e.shiftKey && lastSelected.current) {
                        const lastIri = lastSelected.current.id;
                        const lastIndex = latestItems.current
                            .findIndex(entity => entity.id === lastIri);
                        const currentIndex = latestItems.current
                            .findIndex(entity => entity.id === item.data.id);
                        if (lastIndex >= 0 && currentIndex >= 0) {
                            const nextSelection = new Set(selection);
                            const endIndex = Math.max(lastIndex, currentIndex);
                            for (let i = Math.min(lastIndex, currentIndex); i <= endIndex; i++) {
                                nextSelection.add(latestItems.current[i].id);
                            }
                            onSelectionChanged(nextSelection);
                        }
                    } else if (!selection.has(item.data.id)) {
                        const nextSelection = new Set(multiSelection ? selection : undefined);
                        nextSelection.add(item.data.id);
                        onSelectionChanged(nextSelection);
                    }
                    lastSelected.current = item.data;
                } else {
                    if (selection.has(item.data.id)) {
                        const nextSelection = new Set(selection);
                        nextSelection.delete(item.data.id);
                        onSelectionChanged(nextSelection);
                    }
                }
            }
        }),
        [
            highlightText,
            useDragAndDrop,
            selection,
            onSelectionChanged,
            multiSelection,
            latestItems,
        ]
    );

    const latestSelection = useLatest(selection);
    const latestOnSelectionChanged = useLatest(onSelectionChanged);
    React.useEffect(() => {
        const leftovers = new Set(latestSelection.current);
        for (const item of extendedItems) {
            if (item.active) {
                leftovers.delete(item.data.id);
            }
        }
        if (leftovers.size > 0) {
            latestOnSelectionChanged.current(new Set(
                Array.from(latestSelection.current).filter(iri => !leftovers.has(iri))
            ));
        }
    }, [
        extendedItems,
        computeIsItemDisabled,
        latestSelection,
        latestOnSelectionChanged,
    ]);

    return (
        <SearchResultsContext.Provider value={searchResultsContext}>
            <div className={CLASS_NAME}>
                <FocusGroup>
                    {({ref, controller}) => (
                        <ul ref={ref}
                            className={`${CLASS_NAME}__root`}
                            role='list'
                            aria-multiselectable={true}
                            onClick={controller.defaultClick}
                            onKeyDown={controller.defaultKeyDown}>
                            {extendedItems.map(item => (
                                <ResultItem key={getElementItemKey(item)}
                                    item={item}
                                    selected={selection.has(item.data.id)}
                                />
                            ))}
                        </ul>
                    )}
                </FocusGroup>
                {footer}
            </div>
        </SearchResultsContext.Provider>
    );
}

function useIsItemDisabledWithDefault(
    isItemDisabled: ((item: ElementModel) => boolean) | undefined
): (item: ElementModel) => boolean {
    const {model} = useWorkspace();
    const changeCellsStore = useFrameDebouncedStore(
        useEventStore(model.events, 'changeCells')
    );
    const cellsVersion = useSyncStore(
        isItemDisabled ? neverSyncStore() : changeCellsStore,
        () => model.cellsVersion
    );
    return React.useMemo(() => {
        if (isItemDisabled) {
            return isItemDisabled;
        }
        const presentEntities = getAllPresentEntities(model, cellsVersion);
        return (item: ElementModel) => presentEntities.has(item.id);
    }, [isItemDisabled, cellsVersion, model]);
}

interface ElementItem {
    readonly data: ElementModel;
    readonly active: boolean;
}

function getElementItemKey(item: ElementItem): string {
    return item.data.id;
}

interface SearchResultsContext {
    readonly highlightText: string | undefined;
    readonly useDragAndDrop: boolean;
    readonly selection: ReadonlySet<ElementIri>;
    readonly onSetSelected: (
        item: ElementItem,
        select: boolean,
        e: React.MouseEvent | React.KeyboardEvent
    ) => void;
}

const SearchResultsContext = React.createContext<SearchResultsContext | null>(null);

function useSearchResultsContext(): SearchResultsContext {
    const context = React.useContext(SearchResultsContext);
    if (!context) {
        throw new Error('Reactodia: missing search results context');
    }
    return context;
}

function ResultItem(props: {
    item: ElementItem;
    selected: boolean;
}) {
    const {item, selected} = props;
    const {
        highlightText, useDragAndDrop, selection, onSetSelected,
    } = useSearchResultsContext();
    const {ref, tabIndex} = useFocusGroupItem({
        debugLabel: item.data.id,
        active: item.active,
    });
    return (
        <li ref={ref}
            className={`${CLASS_NAME}__item`}
            role='listitem'>
            <ListElementView
                tabIndex={tabIndex}
                element={item.data}
                highlightText={highlightText}
                disabled={!item.active}
                selected={Boolean(selected)}
                onClick={item.active ? e => onSetSelected(item, !selected, e) : undefined}
                onKeyDown={e => {
                    if (item.active && e.key === ' ') {
                        e.preventDefault();
                        onSetSelected(item, !selected, e);
                    }
                }}
                onDragStart={useDragAndDrop ? e => {
                    const iris: ElementIri[] = [];
                    selection.forEach(iri => iris.push(iri));
                    if (!selection.has(item.data.id)) {
                        iris.push(item.data.id);
                    }
                    return startDragElements(e, iris);
                } : undefined}
            />
        </li>
    );
}
