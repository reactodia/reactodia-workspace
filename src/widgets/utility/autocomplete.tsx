import cx from 'clsx';
import * as React from 'react';

import { EventObserver } from '../../coreUtils/events';
import {
    useAsync, UseAsyncResult, useObservedProperty, useCombinedRef,
} from '../../coreUtils/hooks';
import { useTranslation } from '../../coreUtils/i18n';
import { HtmlSpinner } from '../../diagram/spinner';

import { Dropdown } from './dropdown';
import { ErrorMessage } from './errorMessage';
import {
    FocusGroup, FocusGroupController, useFocusGroup,
} from './focusGroup';
import { NoSearchResults } from './noSearchResults';
import { ProgressBar } from './progressBar';
import {
    SearchInput, SearchInputStore, DataAttributes, useSearchInputStore,
} from './searchInput';

const CLASS_NAME = 'reactodia-autocomplete';

export interface AutocompleteProps<T> extends AutocomplteBaseProps {
    inlineContent: React.ReactNode | undefined;
    inlineStatus?: 'loading' | 'error';
    suggest: (text: string, options: { signal: AbortSignal }) => Promise<readonly T[]>;
    suggestDefault?: (options: { signal: AbortSignal }) => Promise<readonly T[]>;
    suggestDefaultComparator?: (a: T, b: T) => number;
    children: (params: {
        items: readonly T[];
        highlightText: string;
    }) => React.ReactNode;
}

export interface AutocomplteBaseProps {
    /**
     * Additional CSS class for the component.
     */
    className?: string;
    /**
     * Input dropdown expand direction.
     *
     * @default "down"
     */
    direction?: 'down' | 'up';
    /**
     * Debounce timeout in milliseconds after input to perform the text search.
     *
     * @default 200
     */
    searchTimeout?: number;
    /**
     * Minimum number of characters in the search term to initiate the search.
     *
     * @default 2
     */
    minSearchTermLength?: number;
    /**
     * Props for the underlying `<input>` element.
     *
     * @default
     * {
     *     "role": "searchbox", 
     *     "type": "text",
     *     "placeholder": "Search for..."
     * }
     */
    inputProps?: React.HTMLProps<HTMLInputElement> & DataAttributes;
    /**
     * Input field size variant.
     *
     * @default "m"
     */
    sizeVariant?: 'm' | 's';
}

export function Autocomplete<T>(props: AutocompleteProps<T>) {
    const {
        className,
        inlineContent,
        inlineStatus,
        suggest,
        suggestDefault,
        suggestDefaultComparator,
        direction,
        searchTimeout = 200,
        minSearchTermLength = 2,
        inputProps,
        sizeVariant = 'm',
        children,
    } = props;

    const [expanded, setExpanded] = React.useState(false);
    const searchStore = useSearchInputStore({
        initialValue: '',
        submitTimeout: searchTimeout,
        allowSubmit: text => text.length >= minSearchTermLength,
    });
    const searchTerm = useObservedProperty(
        searchStore.events, 'changeValue', () => searchStore.value
    );

    const cancellation = React.useRef<AbortController>();
    const [suggestions, setSuggestions] = React.useState<UseAsyncResult<readonly T[]>>({
        data: undefined,
        status: 'completed',
    });

    React.useEffect(() => {
        const listener = new EventObserver();
        listener.listen(searchStore.events, 'executeSearch', ({value}) => {
            cancellation.current?.abort();
            cancellation.current = new AbortController();
            const signal = cancellation.current.signal;
            setSuggestions(previous => ({data: previous.data, status: 'loading'}));
            suggest(value, {signal}).then(
                items => {
                    setSuggestions({data: items, status: 'completed'});
                },
                error => {
                    setSuggestions(previous => ({data: previous.data, status: 'error'}));
                    console.error(error);
                }
            );
        });
        listener.listen(searchStore.events, 'clearSearch', () => {
            cancellation.current?.abort();
            setSuggestions({data: undefined, status: 'completed'});
        });
    }, [searchStore, suggest, setSuggestions]);

    React.useEffect(() => {
        return () => cancellation.current?.abort();
    }, []);

    const dropdownRef = React.useRef<HTMLDivElement | null>(null);
    const toggleInputRef = React.useRef<HTMLInputElement | null>(null);

    const hasSearchText = searchTerm.length > 0;

    const showDefaultSuggestions = suggestDefault && expanded && !hasSearchText;
    const defaultSuggestions = useAsync({
        input: [suggestDefault, showDefaultSuggestions],
        load: ([loadDefault, shouldLoad], {signal}) =>
            shouldLoad ? loadDefault?.({signal}) : undefined,
    });

    const onClickOutside = React.useCallback(() => {
        if (!hasSearchText) {
            setExpanded(false);
        }
    }, [hasSearchText, setExpanded]);

    React.useLayoutEffect(() => {
        const container = dropdownRef.current;
        if (container) {
            const onFocusout = (e: FocusEvent) => {
                if (!(
                    e.relatedTarget instanceof Node &&
                    container.contains(e.relatedTarget)
                )) {
                    setExpanded(false);
                }
            };
            container.addEventListener('focusout', onFocusout);
            return () => container.removeEventListener('focusout', onFocusout);
        }
    }, [dropdownRef]);

    const displayedResult = React.useMemo(() => {
        if (showDefaultSuggestions) {
            const data = defaultSuggestions.data;
            if (data && suggestDefaultComparator) {
                return {
                    ...defaultSuggestions,
                    data: [...data].sort(suggestDefaultComparator),
                };
            }
            return defaultSuggestions;
        } else {
            return suggestions;
        }
    }, [showDefaultSuggestions, defaultSuggestions, suggestDefaultComparator, suggestions]);

    let content: React.ReactNode;
    if (displayedResult.status === 'error') {
        content = <ErrorMessage error={displayedResult.error} />;
    } else if (displayedResult.data && displayedResult.data.length > 0) {
        content = children({ items: displayedResult.data, highlightText: searchTerm });
    } else {
        content = (
            <NoSearchResults className={`${CLASS_NAME}__no-results`}
                hasQuery={suggestions.data !== undefined}
                minSearchTermLength={minSearchTermLength}
                message={displayedResult.status === 'loading' ? 'Loading...' : undefined}
            />
        );
    }

    return (
        <FocusGroup>
            {({ref}) => (
                <Dropdown innerRef={dropdownRef}
                    className={cx(CLASS_NAME, className)}
                    role='combobox'
                    aria-expanded={expanded}
                    direction={direction}
                    expanded={expanded}
                    onClickOutside={onClickOutside}
                    toggle={
                        <AutocompleteToggle inputRef={toggleInputRef}
                            searchStore={searchStore}
                            hasSearchText={hasSearchText}
                            inlineContent={inlineContent}
                            inlineStatus={inlineStatus}
                            expanded={expanded}
                            setExpanded={setExpanded}
                            inputProps={inputProps}
                            sizeVariant={sizeVariant}
                        />
                    }
                    onClick={() => toggleInputRef.current?.focus()}>
                    <AutocompleteItems innerRef={ref}
                        visible={expanded}
                        dropUp={direction === 'up'}
                        setExpanded={setExpanded}>
                        <ProgressBar state={displayedResult.status} title='Loading...' />
                        {content}
                    </AutocompleteItems>
                </Dropdown>
            )}
        </FocusGroup>
    );
}

function AutocompleteToggle(props: {
    inputRef: React.RefObject<HTMLInputElement | null>,
    searchStore: SearchInputStore;
    hasSearchText: boolean;
    inlineContent: React.ReactNode;
    inlineStatus: 'loading' | 'error' | undefined;
    expanded: boolean;
    setExpanded: (expanded: boolean) => void;
    inputProps?: AutocomplteBaseProps['inputProps'];
    sizeVariant: 'm' | 's';
}) {
    const {
        inputRef, searchStore, hasSearchText, inlineContent, inlineStatus,
        inputProps, sizeVariant, expanded, setExpanded,
    } = props;
    const t = useTranslation();
    const passedRef = useCombinedRef(
        inputRef,
        inputProps?.ref as React.Ref<HTMLInputElement> | undefined
    );

    return (
        <SearchInput className={`${CLASS_NAME}__toggle`}
            store={searchStore}
            sizeVariant={sizeVariant}
            inputProps={{
                ...inputProps,
                ref: passedRef,
                className: cx(`${CLASS_NAME}__toggle-input`, inputProps?.className),
                onClick: e => {
                    setExpanded(true);
                    inputProps?.onClick?.(e);
                },
                onFocus: e => {
                    setExpanded(true);
                    inputProps?.onFocus?.(e);
                },
                onKeyUp: e => {
                    switch (e.key) {
                        case 'Enter': {
                            if (e.currentTarget.value.length > 0) {
                                setExpanded(true);
                            }
                            break;
                        }
                        case 'Escape': {
                            setExpanded(false);
                            break;
                        }
                        default: {
                            setExpanded(true);
                            break;
                        }
                    }
                    inputProps?.onKeyUp?.(e);
                }
            }}
            slotInput={
                <>
                    {inlineContent}
                    {inlineStatus ? (
                        <HtmlSpinner className={`${CLASS_NAME}__spinner`}
                            width={16}
                            height={16}
                            errorOccurred={inlineStatus === 'error'}
                        />
                    ) : null}
                </>
            }
            slotEnd={
                hasSearchText ? undefined : (
                    <button type='button'
                        title={t.text('unified_search.input_collapse.title')}
                        className={`${CLASS_NAME}__toggle-button`}
                        onClick={() => setExpanded(!expanded)}>
                    </button>
                )
            }
        />
    );
}

function AutocompleteItems(props: {
    innerRef: (element: HTMLElement | null) => void;
    visible: boolean;
    dropUp: boolean;
    setExpanded: (nextExpanded: boolean) => void;
    children: React.ReactNode;
}) {
    const {innerRef, visible, dropUp, setExpanded, children} = props;
    const controller = useFocusGroup();

    const onKeyDown = (e: React.KeyboardEvent, controller: FocusGroupController) => {
        if (e.key === 'Escape') {
            setExpanded(false);
        } else {
            controller.defaultKeyDown(e);
        }
    };

    return (
        <div ref={innerRef}
            role='menu'
            className={`${CLASS_NAME}__items reactodia-scrollable`}
            tabIndex={-1}
            onClick={controller.defaultClick}
            onKeyDown={e => onKeyDown(e, controller)}>
            {children}
        </div>
    );
}
