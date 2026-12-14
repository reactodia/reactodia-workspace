import cx from 'clsx';
import * as React from 'react';

import { useEventStore, useSyncStore } from '../../coreUtils/hooks';
import { useTranslation } from '../../coreUtils/i18n';
import {
    ElementTypeIri, ElementTypeModel, PropertyTypeModel, LinkTypeModel,
} from '../../data/model';
import * as Rdf from '../../data/rdf/rdfModel';
import { useWorkspace } from '../../workspace/workspaceContext';

import { highlightSubstring } from './listElementView';

export interface SchemaTypeViewProps<Data extends SchemaTypeData>
    extends React.HTMLProps<HTMLAnchorElement>
{
    typeData: Data;
    label?: string;
    highlightText?: string;
    selected?: boolean;
    sizeVariant?: 'm' | 's';
    inline?: boolean;
}

export interface SchemaTypeData {
    readonly id: string;
    readonly label: readonly Rdf.Literal[];
}

export function ElementTypeView(props: SchemaTypeViewProps<ElementTypeModel>) {
    return <SchemaTypeView typeClass={`${CLASS_NAME}--element-type`} {...props} />;
}

export function PropertyTypeView(props: SchemaTypeViewProps<PropertyTypeModel>) {
    return <SchemaTypeView typeClass={`${CLASS_NAME}--property-type`} {...props} />;
}

export function LinkTypeView(props: SchemaTypeViewProps<LinkTypeModel>) {
    return <SchemaTypeView typeClass={`${CLASS_NAME}--link-type`} {...props} />;
}

interface SpecificSchemaTypeViewProps extends SchemaTypeViewProps<SchemaTypeData> {
    typeClass: string;
}

const CLASS_NAME = 'reactodia-schema-type-view';

function SchemaTypeView(props: SpecificSchemaTypeViewProps) {
    const {
        typeClass, typeData, label, highlightText, selected,
        sizeVariant = 'm',
        inline = false,
        ...restProps
    } = props;
    const t = useTranslation();
    const {model, getElementTypeStyle} = useWorkspace();

    const language = useSyncStore(
        useEventStore(label === undefined ? undefined : model.events, 'changeLanguage'),
        () => model.language
    );
    const typeLabel = label ?? t.formatLabel(typeData.label, typeData.id, language);
    const highlightedLabel = highlightSubstring(
        typeLabel, highlightText, {className: `${CLASS_NAME}__highlighted-term`}
    );

    const typeStyle = getElementTypeStyle([typeData.id as ElementTypeIri]);
    const providedStyle = {
        '--reactodia-element-style-color': typeStyle.color,
    } as React.CSSProperties;

    return (
        <a {...restProps}
            className={cx(
                CLASS_NAME,
                typeClass,
                `${CLASS_NAME}--size-${sizeVariant}`,
                inline ? `${CLASS_NAME}--inline` : undefined,
                selected ? `${CLASS_NAME}--selected` : undefined,
                restProps.className
            )}
            onClick={restProps.onClick ?? (e => e.preventDefault())}
            style={{...providedStyle, ...restProps.style}}
            href={typeData.id}>
            <div className={`${CLASS_NAME}__icon-container`}>
                {typeStyle.icon ? (
                    <img role='presentation'
                        className={cx(
                            `${CLASS_NAME}__icon`,
                            typeStyle.iconMonochrome ? `${CLASS_NAME}__icon--monochrome` : undefined
                        )}
                        src={typeStyle.icon}
                    />
                ) : (
                    <div className={`${CLASS_NAME}__default-icon`} role='none' />
                )}
            </div>
            <div className={`${CLASS_NAME}__label`}>
                {highlightedLabel}
            </div>
            {restProps.children}
        </a>
    );
}
