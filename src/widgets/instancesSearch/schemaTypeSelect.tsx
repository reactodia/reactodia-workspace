import cx from 'clsx';
import * as React from 'react';

import { useObservedProperty } from '../../coreUtils/hooks';
import { Translation, useTranslation } from '../../coreUtils/i18n';
import { KeyedSyncStore, useKeyedSyncStore } from '../../coreUtils/keyedObserver';

import {
    ElementTypeIri, PropertyTypeIri, LinkTypeIri,
} from '../../data/model';
import * as Rdf from '../../data/rdf/rdfModel';
import { DataDiagramModel } from '../../editor/dataDiagramModel';
import { iterateEntitiesOf, iterateRelationsOf } from '../../editor/dataElements';
import {
    subscribeElementTypes, subscribeLinkTypes, subscribePropertyTypes,
} from '../../editor/observedElement';
import { WithFetchStatus } from '../../editor/withFetchStatus';
import { useWorkspace } from '../../workspace/workspaceContext';

import { Autocomplete } from '../utility/autocomplete';
import { useFocusGroupItem } from '../utility/focusGroup';
import { SchemaType, SchemaTypeView } from '../utility/schemaTypeView';

const CLASS_NAME = 'reactodia-schema-type-select';

interface SchemaTypeSelectProps<Kind extends keyof SchemaType> {
    typeKind: Kind;
    selectSingle?: boolean;
    selected: readonly SchemaType[Kind][];
    setSelected: (item: readonly SchemaType[Kind][]) => void;
    placeholder?: string;
    /**
     * @default "m"
     */
    sizeVariant?: 'm' | 's';
}

export function SchemaTypeSelect<Kind extends keyof SchemaType>(
    props: SchemaTypeSelectProps<Kind>
) {
    const {typeKind, selectSingle, selected, setSelected, placeholder, sizeVariant} = props;
    const t = useTranslation();
    const {model} = useWorkspace();
    const {dataProvider} = model;

    const language = useObservedProperty(model.events, 'changeLanguage', () => model.language);

    const suggest = React.useCallback(async (text: string, options: { signal: AbortSignal }) => {
        const {signal} = options;
        switch (typeKind) {
            case 'elementType': {
                return dataProvider.lookupElementTypes({text, signal});
            }
            case 'propertyType': {
                return dataProvider.lookupPropertyTypes({text, signal});
            }
            case 'linkType': {
                return dataProvider.lookupLinkTypes({text, signal});
            }
        }
    }, [typeKind, dataProvider]) as (text: string) => Promise<SchemaType[Kind][]>;

    const suggestDefault = React.useCallback(
        async (
            options: { signal: AbortSignal }
        ): Promise<readonly SchemaType[keyof SchemaType][]> => {
            const {signal} = options;
            switch (typeKind) {
                case 'elementType': {
                    const {elementTypes} = await dataProvider.knownElementTypes({signal});
                    return elementTypes;
                }
                case 'propertyType': {
                    const propertyTypeIds = getPresentPropertyTypes(model);
                    const propertyTypes = await dataProvider.propertyTypes({
                        propertyIds: Array.from(propertyTypeIds),
                        signal,
                    });
                    return Array.from(propertyTypes.values());
                }
                case 'linkType': {
                    const linkTypeIds = getPresentLinkTypes(model);
                    const linkTypes = await dataProvider.linkTypes({
                        linkTypeIds: Array.from(linkTypeIds),
                        signal,
                    });
                    return Array.from(linkTypes.values());
                }
            }
        },
        [typeKind, model, dataProvider]
    ) as () => Promise<SchemaType[Kind][]>;

    const comparator = React.useMemo(
        () => makeSchemaTypesComparator(t, language),
        [t, language]
    );

    const selectedTypeIds = new Set<SchemaType[Kind]['id']>(
        selected.map(item => item.id)
    );

    return (
        <Autocomplete className={CLASS_NAME}
            inlineContent={
                selected.map(typeData => (
                    <WithFetchStatus key={typeData.id}
                        type={typeKind}
                        target={typeData.id}>
                        <SchemaTypeView typeKind={typeKind}
                            typeData={typeData}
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
                        </SchemaTypeView>
                    </WithFetchStatus>
                ))
            }
            suggest={suggest}
            suggestDefault={suggestDefault}
            suggestDefaultComparator={comparator}
            placeholder={placeholder}
            sizeVariant={sizeVariant}>
            {({items: suggestions, highlightText}) => (
                <ul className={`${CLASS_NAME}__items`}>
                    {suggestions.map(item => (
                        <SchemaTypeAutocompleteItem key={item.id}
                            typeKind={typeKind}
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

function makeSchemaTypesComparator(
    t: Translation,
    language: string
) {
    return (
        a: {
            readonly id: string;
            readonly label: readonly Rdf.Literal[];
        },
        b: {
            readonly id: string;
            readonly label: readonly Rdf.Literal[];
        }
    ): number => {
        const aLabel = t.formatLabel(a.label, a.id, language);
        const bLabel = t.formatLabel(b.label, b.id, language);
        return aLabel.localeCompare(bLabel);
    };
}

function SchemaTypeAutocompleteItem<Kind extends keyof SchemaType>(props: {
    typeKind: Kind;
    typeData: SchemaType[Kind];
    highlightText?: string;
    selected: boolean;
    onSelect: () => void;
}) {
    const {typeKind, typeData, highlightText, selected, onSelect} = props;
    const {ref, tabIndex} = useFocusGroupItem({debugLabel: typeData.id});
    return (
        <li ref={ref} role='option'>
            <SchemaTypeView typeKind={typeKind}
                typeData={typeData}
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

export function useProvidedSchemaTypes<Kind extends keyof SchemaType>(
    typeKind: Kind,
    typeIds: readonly SchemaType[Kind]['id'][]
): SchemaType[Kind][] {
    const {model} = useWorkspace();

    type SubscribeTypes = KeyedSyncStore<SchemaType[Kind]['id'], typeof model>;
    let subscribeTypes: SubscribeTypes;
    let typeData: SchemaType[keyof SchemaType][] = [];

    switch (typeKind) {
        case 'elementType': {
            const elementTypeIds = typeIds as readonly ElementTypeIri[];
            subscribeTypes = subscribeElementTypes as SubscribeTypes;
            typeData = elementTypeIds.map(typeId =>
                model.createElementType(typeId).data ?? {
                    id: typeId,
                    label: [],
                }
            );
            break;
        }
        case 'propertyType': {
            const propertyTypeIds = typeIds as readonly PropertyTypeIri[];
            subscribeTypes = subscribePropertyTypes as SubscribeTypes;
            typeData = propertyTypeIds.map(typeId =>
                model.createPropertyType(typeId).data ?? {
                    id: typeId,
                    label: [],
                }
            );
            break;
        }
        case 'linkType': {
            const linkTypeIds = typeIds as readonly LinkTypeIri[];
            subscribeTypes = subscribeLinkTypes as SubscribeTypes;
            typeData = linkTypeIds.map(typeId =>
                model.createLinkType(typeId).data ?? {
                    id: typeId,
                    label: [],
                }
            );
            break;
        }
        default: {
            throw new Error(`Unexpected type kind: ${typeKind}`);
        }
    }

    useKeyedSyncStore(subscribeTypes, typeIds, model);
    return typeData as SchemaType[Kind][];
}
