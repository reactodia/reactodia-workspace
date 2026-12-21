import cx from 'clsx';
import * as React from 'react';

import { useObservedProperty } from '../../coreUtils/hooks';
import { Translation, useTranslation } from '../../coreUtils/i18n';
import { useKeyedSyncStore } from '../../coreUtils/keyedObserver';

import {
    ElementTypeIri, PropertyTypeIri, LinkTypeIri,
    ElementTypeModel, PropertyTypeModel, LinkTypeModel,
} from '../../data/model';
import { DataDiagramModel } from '../../editor/dataDiagramModel';
import { iterateEntitiesOf, iterateRelationsOf } from '../../editor/dataElements';
import type { FetchOperationTargetType } from '../../editor/dataFetcher';
import {
    subscribeElementTypes, subscribeLinkTypes, subscribePropertyTypes,
} from '../../editor/observedElement';
import { WithFetchStatus } from '../../editor/withFetchStatus';
import { useWorkspace } from '../../workspace/workspaceContext';

import {
    ElementTypeView, PropertyTypeView, LinkTypeView, SchemaTypeViewProps, SchemaTypeData,
} from '../dataGraph/schemaTypeView';
import { Autocomplete, AutocomplteBaseProps } from '../utility/autocomplete';
import { useFocusGroupItem } from '../utility/focusGroup';

/**
 * Props for {@link ElementTypeSelect}, {@link PropertyTypeSelect}
 * and {@link LinkTypeSelect} components.
 *
 * @see {@link ElementTypeSelect}
 * @see {@link PropertyTypeSelect}
 * @see {@link LinkTypeSelect}
 */
export interface SchemaTypeSelectProps<Data> extends AutocomplteBaseProps {
    /**
     * Currently selected items.
     */
    selected: readonly Data[];
    /**
     * Handler to change currently selected items.
     *
     * When {@link selectSingle} is set, only a single items or none
     * are passed to the callback.
     */
    setSelected: (item: readonly Data[]) => void;
    /**
     * Whether to allow to select only a single item.
     *
     * @default false
     */
    selectSingle?: boolean;
}

/**
 * Utility component to select an element type with an autocomplte input.
 *
 * @category Components
 */
export function ElementTypeSelect(props: SchemaTypeSelectProps<ElementTypeModel>) {
    const {model} = useWorkspace();
    const dataProvider = model.dataProvider;
    const suggest = React.useCallback(
        async (text: string, options: { signal: AbortSignal }) => {
            const {signal} = options;
            return dataProvider.lookupElementTypes({text, signal});
        },
        [dataProvider]
    );
    const suggestDefault = React.useCallback(
        async (options: { signal: AbortSignal }) => {
            const {signal} = options;
            const typesToLookup = getPresentElementTypes(model);
            const {elementTypes} = await dataProvider.knownElementTypes({signal});
            for (const type of elementTypes) {
                typesToLookup.delete(type.id);
            }
            const fetchedTypes = await dataProvider.elementTypes({
                classIds: Array.from(typesToLookup),
                signal,
            });
            return [...elementTypes, ...fetchedTypes.values()];
        },
        [model, dataProvider]
    );
    return (
        <SchemaTypeSelect {...props}
            TypeView={ElementTypeView}
            typeKind='elementType'
            suggest={suggest}
            suggestDefault={suggestDefault}
        />
    );
}

/**
 * Utility component to select an property type with an autocomplte input.
 *
 * @category Components
 */
export function PropertyTypeSelect(props: SchemaTypeSelectProps<PropertyTypeModel>) {
    const {model} = useWorkspace();
    const dataProvider = model.dataProvider;
    const suggest = React.useCallback(
        async (text: string, options: { signal: AbortSignal }) => {
            const {signal} = options;
            return dataProvider.lookupPropertyTypes({text, signal});
        },
        [dataProvider]
    );
    const suggestDefault = React.useCallback(
        async (options: { signal: AbortSignal }) => {
            const {signal} = options;
            const propertyTypeIds = getPresentPropertyTypes(model);
            const propertyTypes = await dataProvider.propertyTypes({
                propertyIds: Array.from(propertyTypeIds),
                signal,
            });
            return Array.from(propertyTypes.values());
        },
        [model, dataProvider]
    );
    return (
        <SchemaTypeSelect {...props}
            TypeView={PropertyTypeView}
            typeKind='propertyType'
            suggest={suggest}
            suggestDefault={suggestDefault}
        />
    );
}

/**
 * Utility component to select an link type with an autocomplte input.
 *
 * @category Components
 */
export function LinkTypeSelect(props: SchemaTypeSelectProps<LinkTypeModel>) {
    const {model} = useWorkspace();
    const dataProvider = model.dataProvider;
    const suggest = React.useCallback(
        async (text: string, options: { signal: AbortSignal }) => {
            const {signal} = options;
            return dataProvider.lookupLinkTypes({text, signal});
        },
        [dataProvider]
    );
    const suggestDefault = React.useCallback(
        async (options: { signal: AbortSignal }) => {
            const {signal} = options;
            const typesToLookup = getPresentLinkTypes(model);
            const linkTypes = await dataProvider.knownLinkTypes({signal});
            for (const type of linkTypes) {
                typesToLookup.delete(type.id);
            }
            const fetchedTypes = await dataProvider.linkTypes({
                linkTypeIds: Array.from(typesToLookup),
                signal,
            });
            return [...linkTypes, ...fetchedTypes.values()];
        },
        [model, dataProvider]
    );
    return (
        <SchemaTypeSelect {...props}
            TypeView={LinkTypeView}
            typeKind='linkType'
            suggest={suggest}
            suggestDefault={suggestDefault}
        />
    );
}

interface SpecificSchemaTypeSelectProps<Data extends SchemaTypeData>
    extends SchemaTypeSelectProps<Data>
{
    TypeView: React.ComponentType<SchemaTypeViewProps<Data>>;
    typeKind: FetchOperationTargetType;
    suggest: (text: string, options: { signal: AbortSignal }) => Promise<readonly Data[]>;
    suggestDefault: (options: { signal: AbortSignal }) => Promise<readonly Data[]>;
}

const CLASS_NAME = 'reactodia-schema-type-select';

function SchemaTypeSelect<Data extends SchemaTypeData>(
    props: SpecificSchemaTypeSelectProps<Data>
) {
    const {
        TypeView, typeKind, suggest, suggestDefault, selectSingle, selected, setSelected,
        className, direction, searchTimeout, minSearchTermLength, inputProps, sizeVariant,
    } = props;
    const t = useTranslation();
    const {model} = useWorkspace();

    const language = useObservedProperty(model.events, 'changeLanguage', () => model.language);

    const comparator = React.useMemo(
        () => makeSchemaTypesComparator(t, language),
        [t, language]
    );

    const selectedTypeIds = new Set<SchemaTypeData['id']>(
        selected.map(item => item.id)
    );

    return (
        <Autocomplete className={cx(CLASS_NAME, className)}
            inlineContent={
                selected.map(typeData => (
                    <WithFetchStatus key={typeData.id}
                        type={typeKind}
                        target={typeData.id}>
                        <TypeView typeData={typeData}
                            className={`${CLASS_NAME}__selected`}
                            sizeVariant={sizeVariant}>
                            <button
                                className={cx(
                                    `${CLASS_NAME}__selected-remove`,
                                    'reactodia-btn reactodia-btn-default'
                                )}
                                onClick={() => setSelected(
                                    selected.filter(item => item.id !== typeData.id)
                                )}
                            />
                        </TypeView>
                    </WithFetchStatus>
                ))
            }
            suggest={suggest}
            suggestDefault={suggestDefault}
            suggestDefaultComparator={comparator}
            direction={direction}
            searchTimeout={searchTimeout}
            minSearchTermLength={minSearchTermLength}
            inputProps={inputProps}
            sizeVariant={sizeVariant}>
            {({items: suggestions, highlightText}) => (
                <ul className={`${CLASS_NAME}__items`}>
                    {suggestions.map(item => (
                        <SchemaTypeAutocompleteItem key={item.id}
                            TypeView={TypeView}
                            typeData={item}
                            highlightText={highlightText}
                            selected={selectedTypeIds.has(item.id)}
                            onSelect={() => {
                                if (!selectedTypeIds.has(item.id)) {
                                    setSelected(
                                        selectSingle ? [item] : [...selected, item]
                                    );
                                }
                            }}
                        />
                    ))}
                </ul>
            )}
        </Autocomplete>
    );
}

function SchemaTypeAutocompleteItem<Data extends SchemaTypeData>(props: {
    TypeView: React.ComponentType<SchemaTypeViewProps<Data>>;
    typeData: Data;
    highlightText?: string;
    selected: boolean;
    onSelect: () => void;
}) {
    const {TypeView, typeData, highlightText, selected, onSelect} = props;
    const {ref, tabIndex} = useFocusGroupItem({debugLabel: typeData.id});
    return (
        <li ref={ref} role='option'>
            <TypeView typeData={typeData}
                selected={selected}
                highlightText={highlightText}
                className={`${CLASS_NAME}__item`}
                tabIndex={tabIndex}
                onClick={e => {
                    e.preventDefault();
                    onSelect();
                }}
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

function getPresentElementTypes(model: DataDiagramModel): Set<ElementTypeIri> {
    const elementTypeIds = new Set<ElementTypeIri>();
    for (const element of model.elements) {
        for (const entity of iterateEntitiesOf(element)) {
            for (const entityTypeId of entity.types) {
                elementTypeIds.add(entityTypeId);
            }
        }
    }
    return elementTypeIds;
}

function getPresentPropertyTypes(model: DataDiagramModel): Set<PropertyTypeIri> {
    const propertyTypeIds = new Set<PropertyTypeIri>();
    for (const element of model.elements) {
        for (const entity of iterateEntitiesOf(element)) {
            for (const propertyTypeId of Object.keys(entity.properties)) {
                propertyTypeIds.add(propertyTypeId);
            }
        }
    }
    return propertyTypeIds;
}

function getPresentLinkTypes(model: DataDiagramModel): Set<LinkTypeIri> {
    const linkTypeIds = new Set<LinkTypeIri>();
    for (const link of model.links) {
        for (const relation of iterateRelationsOf(link)) {
            linkTypeIds.add(relation.linkTypeId);
        }
    }
    return linkTypeIds;
}

function makeSchemaTypesComparator(t: Translation, language: string) {
    return (a: SchemaTypeData, b: SchemaTypeData): number => {
        const aLabel = t.formatLabel(a.label, a.id, language);
        const bLabel = t.formatLabel(b.label, b.id, language);
        return aLabel.localeCompare(bLabel);
    };
}

export function useProvidedElementTypes(
    typeIds: readonly ElementTypeIri[]
): ElementTypeModel[] {
    const {model} = useWorkspace();
    useKeyedSyncStore(subscribeElementTypes, typeIds, model);
    return typeIds.map(typeId =>
        model.createElementType(typeId).data ?? {
            id: typeId,
            label: [],
        }
    );
}

export function useProvidedPropertyTypes(
    typeIds: readonly PropertyTypeIri[]
): PropertyTypeModel[] {
    const {model} = useWorkspace();
    useKeyedSyncStore(subscribePropertyTypes, typeIds, model);
    return typeIds.map(typeId =>
        model.createPropertyType(typeId).data ?? {
            id: typeId,
            label: [],
        }
    );
}

export function useProvidedLinkTypes(
    typeIds: readonly LinkTypeIri[]
): LinkTypeModel[] {
    const {model} = useWorkspace();
    useKeyedSyncStore(subscribeLinkTypes, typeIds, model);
    return typeIds.map(typeId =>
        model.createLinkType(typeId).data ?? {
            id: typeId,
            label: [],
        }
    );
}
