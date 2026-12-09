import cx from 'clsx';
import * as React from 'react';

import { ElementIri, ElementModel } from '../../data/model';
import { DataProvider } from '../../data/dataProvider';

import { Autocomplete } from '../utility/autocomplete';
import { useFocusGroupItem } from '../utility/focusGroup';
import { InlineEntity } from '../utility/inlineEntity';
import { ListElementView } from '../utility/listElementView';

import { iterateEntitiesOf } from '../../editor/dataElements';
import { useWorkspace } from '../../workspace/workspaceContext';

const CLASS_NAME = 'reactodia-entity-select';

export function EntitySelect(props: {
    dataProvider: DataProvider;
    selectedStatus?: 'loading' | 'error';
    selected: readonly ElementModel[];
    setSelected: (
        update: (previous: readonly ElementModel[]) => readonly ElementModel[]
    ) => void;
    placeholder?: string;
    /**
     * @default "m"
     */
    sizeVariant?: 'm' | 's';
}) {
    const {
        dataProvider, selectedStatus, selected, setSelected, placeholder, sizeVariant,
    } = props;

    const {model} = useWorkspace();

    const suggest = React.useCallback(async (text: string, options: { signal: AbortSignal }) => {
        const {signal} = options;
        const items = await dataProvider.lookup({text, signal});
        return items.map(item => item.element);
    }, [dataProvider]);

    const suggestDefault = React.useCallback(async (options: { signal: AbortSignal }) => {
        const entities = new Map<ElementIri, ElementModel>();
        for (const element of model.elements) {
            for (const entity of iterateEntitiesOf(element)) {
                entities.set(entity.id, entity);
            }
        }
        const entityList = Array.from(entities.values());
        const language = model.language;
        entityList.sort((a, b) => {
            const aLabel = model.locale.formatEntityLabel(a, language);
            const bLabel = model.locale.formatEntityLabel(b, language);
            return aLabel.localeCompare(bLabel);
        });
        return entityList;
    }, [model]);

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
            suggest={suggest}
            suggestDefault={suggestDefault}
            placeholder={placeholder}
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
