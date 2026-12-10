import { TranslatedText } from '../../coreUtils/i18n';
import { ElementIri, ElementTypeIri, LinkTypeIri, PropertyTypeIri } from '../../data/model';
import { LookupPattern } from '../../data/dataProvider';
import type * as Rdf from '../../data/rdf/rdfModel';

/**
 * Abstract search pattern type for search criteria in
 * {@link SearchSectionEntities} and {@link InstancesSearch}.
 *
 * Compared to {@link LookupPattern}, a search pattern represents
 * displayed or edited state for a {@link SearchCriterionOption}.
 * This state can be converted into {@link LookupPattern} with
 * validation, serialized to/deserialized from a plain JSON value.
 *
 * **Example**:
 * ```ts
 * class FromNamedSet extends SearchPattern<{
 *     readonly setIri: Rdf.NamedNode;
 * }> {
 *     generate(
 *         context: SearchPatternGenerateContext
 *     ): LookupPattern | SearchPatternError {
 *         // ...
 *     }
 * 
 *     static readonly fromJSONType: RawFromNamedSet['@type'] =
 *         'FromNamedSet';
 * 
 *     static fromJSON(
 *         raw: RawFromNamedSet,
 *         context: 
 *     ): FromNamedSet {
 *         const {setIri} = raw;
 *         return new FromNamedSet({
 *             setIri: context.factory.namedNode(setIri),
 *         });
 *     }
 * 
 *     toJSON(
 *         context: SearchPatternToJsonContext
 *     ): RawFromNamedSet {
 *         const {setIri} = this.state;
 *         return {
 *             '@type': 'FromNamedSet',
 *             setIri: setIri.value,
 *         };
 *     }
 * }
 * 
 * SearchPattern.define(FromNamedSet);
 * 
 * interface RawFromNamedSet {
 *     '@type': 'FromNamedSet';
 *     setIri: string;
 * }
 * ```
 *
 * @see {@link SearchPattern.define}
 */
export abstract class SearchPattern<S = unknown> {
    constructor(
        /**
         * Search pattern state.
         */
        readonly state: S
    ) {}

    /**
     * Generates a valid {@link LookupPattern} from the pattern or
     * {@link SearchPatternError} if it's incomplete or contradictory.
     */
    abstract generate(
        context: SearchPatternGenerateContext
    ): LookupPattern | SearchPatternError;

    /**
     * Serializes the pattern to a plain JSON-stringifiable value.
     */
    abstract toJSON(
        context: SearchPatternToJsonContext
    ): RawSearchPattern;

    /**
     * Utility function to define {@link SearchPattern search pattern} type
     * and assert its contract on serialization.
     */
    static define(type: SearchPatternType): void {
        if (typeof type.fromJSONType !== 'string') {
            throw new Error('Missing or invalid "fromJSONType" on a search pattern type');
        } else if (typeof type.fromJSON !== 'function') {
            throw new Error('Missing or invalid "fromJSON" on a search pattern type');
        }
    }

    /**
     * Utility function to generate lookup patterns from an array of search patterns,
     * returing all collected errors instead if any error is produced.
     */
    static generateMany(
        patterns: readonly SearchPattern[],
        context: SearchPatternGenerateContext
    ): LookupPattern[] | SearchPatternError {
        const results: LookupPattern[] = [];
        const errors: SearchPatternErrorItem[] = [];
        let hasError = false;
        for (const pattern of patterns) {
            const result = pattern.generate(context);
            if (result.type === 'error') {
                hasError = true;
                for (const error of result.errors) {
                    errors.push(error);
                }
            } else {
                results.push(result);
            }
        }
        return hasError ? {type: 'error', errors} : results;
    }
}

/**
 * Describes a serializable {@link SearchPattern search pattern type}.
 */
export interface SearchPatternType<P extends SearchPattern = SearchPattern> {
    new (...args: any[]): P;
    /**
     * Unique identifier string to act as determine a search pattern type
     * for a serialized pattern state.
     */
    readonly fromJSONType: ReturnType<P['toJSON']>['@type'];
    /**
     * Deserializes the pattern from a plain JSON-stringifiable value.
     */
    fromJSON(
        state: ReturnType<P['toJSON']>,
        context: SearchPatternFromJsonContext
    ): P;
}

/**
 * A combined error from search pattern {@link SearchPattern.generate generation}.
 */
export interface SearchPatternError {
    /**
     * Error result type.
     */
    readonly type: 'error';
    /**
     * All collected generation errors.
     */
    readonly errors: readonly SearchPatternErrorItem[];
}

/**
 * A sigle error related to search pattern {@link SearchPattern.generate generation}
 * from a `target` pattern.
 */
export interface SearchPatternErrorItem {
    /**
     * Target search pattern from which the error originates.
     */
    readonly target: SearchPattern;
    /**
     * Error message.
     */
    readonly message: string | TranslatedText;
}

/**
 * Context for {@link SearchPattern.generate}.
 */
export interface SearchPatternGenerateContext {
    /**
     * An [RDF term factory](https://rdf.js.org/data-model-spec/#datafactory-interface)
     * to create RDF terms for identifiers and property values.
     */
    readonly factory: Rdf.DataFactory;
}

/**
 * Context for {@link SearchPattern.toJSON}.
 */
export interface SearchPatternToJsonContext {
    /**
     * Serializes a sub-pattern.
     */
    readonly toJson: (pattern: SearchPattern) => RawSearchPattern;
}

/**
 * Context for {@link SearchPatternType.fromJSON}.
 */
export interface SearchPatternFromJsonContext {
    /**
     * An [RDF term factory](https://rdf.js.org/data-model-spec/#datafactory-interface)
     * to create RDF terms for identifiers and property values.
     */
    readonly factory: Rdf.DataFactory;
    /**
     * Deserializes a sub-pattern.
     */
    readonly fromJson: (pattern: RawSearchPattern) => SearchPattern;
}

/**
 * Base type for serialized {@link SearchPattern search pattern}.
 */
export interface RawSearchPattern {
    '@type': string;
}

/**
 * Search pattern corresponding to {@link LookupPatternAnd}.
 *
 * @see {@link SearchCriterionAnd}
 */
export class SearchPatternAnd extends SearchPattern<{
    readonly patterns: readonly SearchPattern[];
}> {
    generate(
        context: SearchPatternGenerateContext
    ): LookupPattern | SearchPatternError {
        const {patterns} = this.state;
        if (patterns.length === 0) {
            return {
                type: 'error',
                errors: [{
                    target: this,
                    message: TranslatedText.text(
                        'search_criteria.error.required_at_least_one_pattern'
                    ),
                }],
            };
        }
        const inner = SearchPattern.generateMany(patterns, context);
        return Array.isArray(inner) ? {type: 'and', patterns: inner} : inner;
    }

    static readonly fromJSONType: RawPatternAnd['@type'] = 'PatternAnd';

    static fromJSON(
        raw: RawPatternAnd,
        context: SearchPatternFromJsonContext
    ): SearchPatternAnd {
        const {patterns} = raw;
        return new SearchPatternAnd({
            patterns: patterns.map(p => context.fromJson(p)),
        });
    }

    toJSON(context: SearchPatternToJsonContext): RawPatternAnd {
        const {patterns} = this.state;
        return {
            '@type': 'PatternAnd',
            patterns: patterns.map(p => context.toJson(p)),
        };
    }
}

SearchPattern.define(SearchPatternAnd);

interface RawPatternAnd {
    '@type': 'PatternAnd';
    patterns: RawSearchPattern[];
}

/**
 * Search pattern corresponding to {@link LookupPatternOr}.
 *
 * @see {@link SearchCriterionOr}
 */
export class SearchPatternOr extends SearchPattern<{
    readonly patterns: readonly SearchPattern[];
}> {
    generate(
        context: SearchPatternGenerateContext
    ): LookupPattern | SearchPatternError {
        const {patterns} = this.state;
        if (patterns.length === 0) {
            return {
                type: 'error',
                errors: [{
                    target: this,
                    message: TranslatedText.text(
                        'search_criteria.error.required_at_least_one_pattern'
                    ),
                }],
            };
        }
        const inner = SearchPattern.generateMany(patterns, context);
        return Array.isArray(inner) ? {type: 'or', patterns: inner} : inner;
    }

    static readonly fromJSONType: RawPatternOr['@type'] = 'PatternOr';

    static fromJSON(
        raw: RawPatternOr,
        context: SearchPatternFromJsonContext
    ): SearchPatternOr {
        const {patterns} = raw;
        return new SearchPatternOr({
            patterns: patterns.map(p => context.fromJson(p)),
        });
    }

    toJSON(context: SearchPatternToJsonContext): RawPatternOr {
        const {patterns} = this.state;
        return {
            '@type': 'PatternOr',
            patterns: patterns.map(p => context.toJson(p)),
        };
    }
}

SearchPattern.define(SearchPatternOr);

interface RawPatternOr {
    '@type': 'PatternOr';
    patterns: RawSearchPattern[];
}

/**
 * Search pattern corresponding to {@link LookupPatternMinus}.
 *
 * @see {@link SearchCriterionMinus}
 */
export class SearchPatternMinus extends SearchPattern<{
    readonly pattern: SearchPattern;
    readonly exclude: SearchPattern;
}> {
    generate(
        context: SearchPatternGenerateContext
    ): LookupPattern | SearchPatternError {
        const {pattern, exclude} = this.state;
        const generated = SearchPattern.generateMany([pattern, exclude], context);
        if (!Array.isArray(generated)) {
            return generated;
        }
        const [generatedPattern, generatedExclude] = generated;
        return {
            type: 'minus',
            pattern: generatedPattern,
            exclude: generatedExclude,
        };
    }

    static readonly fromJSONType: RawPatternMinus['@type'] = 'PatternMinus';

    static fromJSON(
        raw: RawPatternMinus,
        context: SearchPatternFromJsonContext
    ): SearchPatternMinus {
        const {pattern, exclude} = raw;
        return new SearchPatternMinus({
            pattern: context.fromJson(pattern),
            exclude: context.fromJson(exclude),
        });
    }

    toJSON(context: SearchPatternToJsonContext): RawPatternMinus {
        const {pattern, exclude} = this.state;
        return {
            '@type': 'PatternMinus',
            pattern: context.toJson(pattern),
            exclude: context.toJson(exclude),
        };
    }
}

SearchPattern.define(SearchPatternMinus);

interface RawPatternMinus {
    '@type': 'PatternMinus';
    pattern: RawSearchPattern;
    exclude: RawSearchPattern;
}

/**
 * Search pattern corresponding to {@link LookupPatternHasType}.
 *
 * @see {@link SearchCriterionHasType}
 */
export class SearchPatternHasType extends SearchPattern<{
    readonly elementType?: ElementTypeIri;
}> {
    generate(
        context: SearchPatternGenerateContext
    ): LookupPattern | SearchPatternError {
        const {elementType} = this.state;
        if (!elementType) {
            return {
                type: 'error',
                errors: [{
                    target: this,
                    message: TranslatedText.text(
                        'search_criteria.error.required_element_type'
                    ),
                }],
            };
        }
        return {
            type: 'hasType',
            elementType,
        };
    }

    static readonly fromJSONType: RawPatternHasType['@type'] = 'PatternHasType';

    static fromJSON(raw: RawPatternHasType): SearchPatternHasType {
        const {elementType} = raw;
        return new SearchPatternHasType({elementType});
    }

    toJSON(context: SearchPatternToJsonContext): RawPatternHasType {
        const {elementType} = this.state;
        return {
            '@type': 'PatternHasType',
            elementType,
        };
    }
}

SearchPattern.define(SearchPatternHasType);

interface RawPatternHasType {
    '@type': 'PatternHasType';
    elementType?: ElementTypeIri;
}

/**
 * Search pattern corresponding to {@link LookupPatternConnectedTo}.
 *
 * @see {@link SearchCriterionConnectedTo}
 */
export class SearchPatternConnectedTo extends SearchPattern<{
    readonly mode: 'allow' | 'ignore';
    readonly linkTypes: readonly LinkTypeIri[];
    readonly direction?: 'in' | 'out';
    readonly other?: SearchPattern;
}> {
    constructor(state: Partial<SearchPatternConnectedTo['state']>) {
        super({
            ...state,
            mode: state.mode ?? 'allow',
            linkTypes: state.linkTypes ?? [],
        });
    }

    generate(
        context: SearchPatternGenerateContext
    ): LookupPattern | SearchPatternError {
        const {mode, linkTypes, direction, other} = this.state;
        const otherPattern = other?.generate(context);
        if (otherPattern?.type === 'error') {
            return otherPattern;
        }
        return {
            type: 'connectedTo',
            allowLinks: mode === 'allow' && linkTypes.length > 0
                ? linkTypes : undefined,
            ignoreLinks: mode === 'ignore' && linkTypes.length > 0
                ? linkTypes : undefined,
            direction,
            other: otherPattern,
        };
    }

    static readonly fromJSONType: RawPatternConnectedTo['@type'] = 'PatternConnectedTo';

    static fromJSON(
        raw: RawPatternConnectedTo,
        context: SearchPatternFromJsonContext
    ): SearchPatternConnectedTo {
        const {mode, linkTypes, direction, other} = raw;
        return new SearchPatternConnectedTo({
            mode,
            linkTypes: [...linkTypes],
            direction,
            other: other ? context.fromJson(other) : undefined,
        });
    }

    toJSON(context: SearchPatternToJsonContext): RawPatternConnectedTo {
        const {mode, linkTypes, direction, other} = this.state;
        return {
            '@type': 'PatternConnectedTo',
            mode,
            linkTypes: [...linkTypes],
            direction,
            other: other ? context.toJson(other) : undefined,
        };
    }
}

SearchPattern.define(SearchPatternConnectedTo);

interface RawPatternConnectedTo {
    '@type': 'PatternConnectedTo';
    mode: 'allow' | 'ignore';
    linkTypes: LinkTypeIri[];
    direction?: 'in' | 'out';
    other?: RawSearchPattern;
}

/**
 * Search pattern corresponding to {@link LookupPatternFromValues}.
 *
 * @see {@link SearchCriterionFromValues}
 */
export class SearchPatternFromValues extends SearchPattern<{
    readonly values: readonly ElementIri[];
}> {
    generate(
        context: SearchPatternGenerateContext
    ): LookupPattern | SearchPatternError {
        const {values} = this.state;
        return {
            type: 'fromValues',
            values,
        };
    }

    static readonly fromJSONType: RawPatternFromValues['@type'] = 'PatternFromValues';

    static fromJSON(raw: RawPatternFromValues): SearchPatternFromValues {
        const {values} = raw;
        return new SearchPatternFromValues({values});
    }

    toJSON(context: SearchPatternToJsonContext): RawPatternFromValues {
        const {values} = this.state;
        return {
            '@type': 'PatternFromValues',
            values,
        };
    }
}

SearchPattern.define(SearchPatternFromValues);

interface RawPatternFromValues {
    '@type': 'PatternFromValues';
    values: readonly ElementIri[];
}

/**
 * Search pattern corresponding to {@link LookupPatternHasProperty}.
 *
 * @see {@link SearchCriterionHasProperty}
 */
export class SearchPatternHasProperty extends SearchPattern<{
    readonly propertyType?: PropertyTypeIri;
    readonly values?: ReadonlyArray<Rdf.NamedNode | Rdf.Literal>;
}> {
    generate(
        context: SearchPatternGenerateContext
    ): LookupPattern | SearchPatternError {
        const {propertyType, values} = this.state;
        if (!propertyType) {
            return {
                type: 'error',
                errors: [{
                    target: this,
                    message: TranslatedText.text(
                        'search_criteria.error.required_property_type'
                    ),
                }],
            };
        }
        return {
            type: 'hasProperty',
            propertyType,
            values,
        };
    }

    static readonly fromJSONType: RawPatternHasProperty['@type'] = 'PatternHasProperty';

    static fromJSON(
        raw: RawPatternHasProperty,
        context: SearchPatternFromJsonContext
    ): SearchPatternHasProperty {
        const {propertyType, values} = raw;
        return new SearchPatternHasProperty({
            propertyType,
            values: values?.map(v => context.factory.fromTerm(
                // oxlint-disable-next-line @typescript-eslint/no-unsafe-argument
                v as any
            ) as Rdf.NamedNode | Rdf.Literal),
        });
    }

    toJSON(context: SearchPatternToJsonContext): RawPatternHasProperty {
        const {propertyType, values} = this.state;
        return {
            '@type': 'PatternHasProperty',
            propertyType,
            values,
        };
    }
}

SearchPattern.define(SearchPatternHasProperty);

interface RawPatternHasProperty {
    '@type': 'PatternHasProperty';
    propertyType?: PropertyTypeIri;
    values?: readonly (
        | Pick<Rdf.NamedNode, 'termType' | 'value'>
        | Pick<Rdf.Literal, 'termType' | 'value' | 'datatype' | 'language'>
    )[];
}
