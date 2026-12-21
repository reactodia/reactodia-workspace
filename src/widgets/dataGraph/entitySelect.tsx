import cx from 'clsx';
import * as React from 'react';

import { useObservedProperty } from '../../coreUtils/hooks';

import { ElementIri, ElementModel } from '../../data/model';
import { DataProvider } from '../../data/dataProvider';

import { Autocomplete, AutocomplteBaseProps } from '../utility/autocomplete';
import { useFocusGroupItem } from '../utility/focusGroup';
import { InlineEntity } from '../dataGraph/inlineEntity';
import { ListElementView } from '../dataGraph/listElementView';

import { iterateEntitiesOf } from '../../editor/dataElements';
import { useWorkspace } from '../../workspace/workspaceContext';

const CLASS_NAME = 'reactodia-entity-select';

/**
 * Props for {@link EntitySelect} component.
 *
 * @see {@link EntitySelect}
 */
export interface EntitySelectProps extends AutocomplteBaseProps {
    /**
     * Currently selected entities.
     */
    selected: readonly ElementModel[];
    /**
     * Handler to change currently selected entities.
     *
     * When {@link selectSingle} is set, only a single entity or none
     * are passed to the callback.
     */
    setSelected: (
        update: (previous: readonly ElementModel[]) => readonly ElementModel[]
    ) => void;
    /**
     * Whether to allow to select only a single entity.
     *
     * @default false
     */
    selectSingle?: boolean;
    /**
     * Loading status to display for selected entities.
     *
     * @default undefined
     */
    selectedStatus?: 'loading' | 'error';
    /**
     * Handler to provide suggested entities from typed search text.
     *
     * **Default** is using {@link DataProvider.lookup} with a text pattern.
     */
    suggest?: (
        text: string,
        options: { signal: AbortSignal; }
    ) => Promise<readonly ElementModel[]>;
    /**
     * Handler to provide default suggested entities when no search text
     * is typed yet.
     *
     * **Default** is to show entities that are currently displayed on the diagram.
     */
    suggestDefault?: (
        options: { signal: AbortSignal }
    ) => Promise<readonly ElementModel[]>;
}

/**
 * Utility component to select an entity with an autocomplte input.
 *
 * @category Components
 */
export function EntitySelect(props: EntitySelectProps) {
    const {
        selectedStatus, selected, setSelected, suggest, suggestDefault,
        className, direction, searchTimeout, minSearchTermLength, inputProps, sizeVariant,
    } = props;

    const {model} = useWorkspace();

    const onSuggest = React.useCallback(async (text: string, options: { signal: AbortSignal }) => {
        if (suggest) {
            return suggest(text, options);
        }
        const {signal} = options;
        const items = await model.dataProvider.lookup({text, signal});
        return items.map(item => item.element);
    }, [model, suggest]);

    const onSuggestDefault = React.useCallback(async (options: { signal: AbortSignal }) => {
        if (suggestDefault) {
            return suggestDefault(options);
        }
        const entities = new Map<ElementIri, ElementModel>();
        for (const element of model.elements) {
            for (const entity of iterateEntitiesOf(element)) {
                entities.set(entity.id, entity);
            }
        }
        return Array.from(entities.values());
    }, [model, suggestDefault]);

    const language = useObservedProperty(model.events, 'changeLanguage', () => model.language);
    const suggestDefaultComparator = React.useCallback((a: ElementModel, b: ElementModel) => {
        const aLabel = model.locale.formatEntityLabel(a, language);
        const bLabel = model.locale.formatEntityLabel(b, language);
        return aLabel.localeCompare(bLabel);
    }, [model.locale, language]);

    const selectedSet = React.useMemo(() => new Set(selected.map(v => v.id)), [selected]);
    return (
        <Autocomplete
            inlineContent={
                <>
                    {selected.map(item =>
                        <InlineEntity key={item.id}
                            className={`${CLASS_NAME}__selected`}
                            target={item}
                            block
                            sizeVariant={sizeVariant}>
                            <button
                                className={cx(
                                    `${CLASS_NAME}__selected-remove`,
                                    'reactodia-btn reactodia-btn-default'
                                )}
                                onClick={() => {
                                    setSelected(previous => previous.filter(v => v.id !== item.id));
                                }}
                            />
                        </InlineEntity>
                    )}
                </>
            }
            inlineStatus={selectedStatus}
            suggest={onSuggest}
            suggestDefault={onSuggestDefault}
            suggestDefaultComparator={suggestDefaultComparator}
            className={className}
            direction={direction}
            searchTimeout={searchTimeout}
            minSearchTermLength={minSearchTermLength}
            inputProps={inputProps}
            sizeVariant={sizeVariant}>
            {({items: suggestions, highlightText}) => (
                <ul className={`${CLASS_NAME}__items`}>
                    {suggestions.map(item => (
                        <EntityAutocompleteItem key={item.id}
                            element={item}
                            highlightText={highlightText}
                            selected={selectedSet.has(item.id)}
                            onSelect={() => setSelected(previous => {
                                return previous.some(v => v.id === item.id)
                                    ? previous.filter(v => v.id !== item.id)
                                    : [...previous, item];
                            })}
                        />
                    ))}
                </ul>
            )}
        </Autocomplete>
    );
}

function EntityAutocompleteItem(props: {
    element: ElementModel;
    highlightText?: string;
    selected: boolean;
    onSelect: () => void;
}) {
    const {element, highlightText, selected, onSelect} = props;
    const {ref, tabIndex} = useFocusGroupItem({debugLabel: element.id});
    return (
        <li ref={ref}>
            <ListElementView tabIndex={tabIndex}
                element={element}
                highlightText={highlightText}
                selected={selected}
                onClick={onSelect}
                onKeyDown={e => {
                    if (e.key === ' ') {
                        e.preventDefault();
                        onSelect();
                    }
                }}
            />
        </li>
    );
}
