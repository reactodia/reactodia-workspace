/*!
 * Reactodia Workspace library https://reactodia.github.io/
 *
 * Copyright (C) 2026 Alexey Morozov (https://github.com/AlexeyMz)
 * Copyright (C) 2019 metaphacts GmbH.
 * License: LGPL-2.1 or later.
 */
import '../styles/main.scss';

export { mapAbortedToNull, delay } from './coreUtils/async';
export { moveComparator, shallowArrayEqual } from './coreUtils/collections';
export { useColorScheme } from './coreUtils/colorScheme';
export {
    type Listener, type AnyListener, type AnyEvent, type PropertyChange,
    type Events, type EventTrigger, EventObserver, EventSource,
} from './coreUtils/events';
export {
    type SyncStore, useEventStore, useFrameDebouncedStore, useObservedProperty,
    useSyncStore, useSyncStoreWithComparator,
    type UseAsyncResult, useAsync,
} from './coreUtils/hooks';
export type { HotkeyString } from './coreUtils/hotkey';
export {
    type LabelLanguageSelector, type TranslatedProperty, TranslatedText, type Translation,
    TranslationProvider, useTranslation,
} from './coreUtils/i18n';
export { KeyedObserver, type KeyedSyncStore, useKeyedSyncStore } from './coreUtils/keyedObserver';
export { Debouncer } from './coreUtils/scheduler';
export { useWorker } from './coreUtils/workers';

export * from './data/dataProvider';
export * from './data/model';
export {
    type MetadataProvider,
    type MetadataCreateOptions, type MetadataCreatedEntity, type MetadataCreatedRelation,
    type MetadataCanConnect, type MetadataCanModifyEntity, type MetadataCanModifyRelation,
    type MetadataEntityShape, type MetadataRelationShape, type MetadataPropertyShape,
    BaseMetadataProvider,
} from './data/metadataProvider';
export {
    type ValidationProvider,type  ValidationEvent, type ValidationResult, type ValidatedElement,
    type ValidatedLink, type ValidationSeverity,
} from './data/validationProvider';
export {
    DiagramContextV1, PlaceholderDataProperty, PlaceholderEntityType, PlaceholderRelationType,
    TemplateProperties, TemplateState, type TemplateProperty, type PinnedProperties,
    type AnnotationContent, type AnnotationTextStyle, type ColorVariant,
} from './data/schema';
export * from './data/composite/composite';
export {
    DecoratedDataProvider, type DecoratedDataProviderOptions, type DecoratedMethodName,
    delayProviderDecorator,
} from './data/decorated/decoratedDataProvider';
export { EmptyDataProvider } from './data/decorated/emptyDataProvider';
export {
    IndexedDbCachedProvider, type IndexedDbCachedProviderOptions,
} from './data/indexedDb/indexedDbCachedProvider';
export { type MemoryDataset, IndexQuadBy, indexedDataset } from './data/rdf/memoryDataset';
export * from './data/rdf/rdfDataProvider';
/**
 * Utility namespace to work with [RDF.js model](https://rdf.js.org/data-model-spec/).
 *
 * @category Core
 */
export * as Rdf from './data/rdf/rdfModel';
export * from './data/rdf/vocabulary';
export {
    SparqlDataProvider, type SparqlDataProviderOptions, type SparqlProviderChunkOptions,
} from './data/sparql/sparqlDataProvider';
export * from './data/sparql/sparqlDataProviderSettings';
export {
    type SparqlQuerySource, HttpSparqlQuerySource, type HttpSparqlQuerySourceOptions,
    type SparqlQueryFunction, SparqlResponseError,
} from './data/sparql/sparqlQuerySource';

export {
    type CanvasApi, type CanvasMetrics, type CanvasPaneMetrics, type CanvasEvents,
    type CanvasPointerEvent, type CanvasPointerUpEvent, type CanvasScrollEvent,
    type CanvasDragoverEvent, type CanvasDropEvent, type CanvasContextMenuEvent,
    type CanvasResizeEvent, type CanvasKeyboardEvent,
    type CanvasPointerMode, type ZoomOptions, type ScaleOptions, type CenterToOptions,
    type ViewportOptions, type ExportSvgOptions, type ExportRasterOptions,
    useCanvas,
} from './diagram/canvasApi';
export { type CanvasHotkey, useCanvasHotkey } from './diagram/canvasHotkey';
export {
    RestoreGeometry, setElementState, setElementExpanded, setLinkState,
    changeLinkTypeVisibility, restoreCapturedLinkGeometry, restoreViewport,
    placeElementsAroundTarget,
} from './diagram/commands';
export * from './diagram/customization';
export {
    Element, type ElementEvents, type ElementProps,
    Link, type LinkEvents, type LinkProps,
    type Cell, LinkVertex, VoidElement, type LinkTypeVisibility,
} from './diagram/elements';
export { ElementDecoration } from './diagram/elementLayer';
export {
    Rect, type ShapeGeometry, type Size, type SizeProvider, Vector,
    boundsOf, calculateAveragePosition,
    computePolyline, computePolylineLength, findElementAtPoint, findNearestSegmentIndex,
    getContentFittingBox, getPointAlongPolyline, isPolylineEqual, pathFromPolyline,
} from './diagram/geometry';
export { type CellsChangedEvent } from './diagram/graph';
export * from './diagram/history';
export {
    type CalculatedLayout, type LayoutGraph, type LayoutState, type LayoutNode, type LayoutLink,
    type LayoutTypeProvider, type LayoutFunction,
    calculateLayout, applyLayout, uniformGrid, translateToPositiveQuadrant,
} from './diagram/layout';
export { type DefaultLayouts, defineLayoutWorker } from './diagram/layoutDefault';
export {
    LinkPath, type LinkPathProps,
    LinkLabel, type LinkLabelProps,
    LinkVertices, type LinkVerticesProps,
} from './diagram/linkLayer';
export { DefaultLinkRouter, type DefaultLinkRouterOptions } from './diagram/linkRouter';
export { DefaultTranslation, DefaultTranslationBundle } from './diagram/locale';
export { type DiagramModel, type DiagramModelEvents, type GraphStructure } from './diagram/model';
export { CanvasPlaceAt, type CanvasPlaceAtLayer } from './diagram/placeLayer';
export {
    type RenderingState, type RenderingStateEvents, RenderingLayer, useLayerDebouncedStore,
} from './diagram/renderingState';
export {
    type SharedCanvasState, type SharedCanvasStateEvents, type CellHighlighter,
    type FindCanvasEvent, RenameLinkToLinkStateProvider,
} from './diagram/sharedCanvasState';
export { Spinner, type SpinnerProps, HtmlSpinner } from './diagram/spinner';

export {
    AnnotationElement, AnnotationLink,
    type SerializedAnnotationElement, type SerializedAnnotationLink,
} from './editor/annotationCells';
export {
    AuthoringState, type AuthoringEvent, type AuthoredEntity, type AuthoredRelation,
    type AuthoredEntityAdd, type AuthoredEntityChange, type AuthoredEntityDelete,
    type AuthoredRelationAdd, type AuthoredRelationChange, type AuthoredRelationDelete,
    TemporaryState,
} from './editor/authoringState';
export { BuiltinDialogType } from './editor/builtinDialogType';
export {
    type DataDiagramModel, type DataDiagramModelEvents, type DataGraphStructure,
    requestElementData, restoreLinksBetweenElements, type RequestLinksOptions,
} from './editor/dataDiagramModel';
export {
    EntityElement, type EntityElementEvents, type EntityElementProps,
    EntityGroup, type EntityGroupEvents, type EntityGroupProps, type EntityGroupItem,
    type SerializedEntityElement, type SerializedEntityGroup, type SerializedEntityGroupItem,
    RelationLink, type RelationLinkEvents, type RelationLinkProps,
    RelationGroup, type RelationGroupEvents, type RelationGroupProps, type RelationGroupItem,
    type SerializedRelationLink, type SerializedRelationGroup, type SerializedRelationGroupItem,
    ElementType, type ElementTypeEvents,
    LinkType, type LinkTypeEvents,
    PropertyType, type PropertyTypeEvents,
    changeEntityData, setEntityElementData, setEntityGroupItems, iterateEntitiesOf,
    changeRelationData, setRelationGroupItems, setRelationLinkData, iterateRelationsOf,
} from './editor/dataElements';
export {
    type ChangeOperationsEvent, type FetchOperation, type FetchOperationFail,
    type FetchOperationTargetType, type FetchOperationTypeToTarget,
    type FetchOperationElement, type FetchOperationLink, type FetchOperationElementType,
    type FetchOperationLinkType, type FetchOperationPropertyType,
} from './editor/dataFetcher';
export {
    type DataLocaleProvider, DefaultDataLocaleProvider, type DefaultDataLocaleProviderOptions,
    useResolvedAssetUrl,
} from './editor/dataLocaleProvider';
export { type EditorEvents, EditorController } from './editor/editorController';
export {
    groupEntities, type GroupEntitiesParams,
    ungroupAllEntities, type UngroupAllEntitiesParams,
    ungroupSomeEntities, type UngroupSomeEntitiesParams,
} from './editor/elementGrouping';
export {
    subscribeElementTypes, subscribeLinkTypes, subscribePropertyTypes,
} from './editor/observedElement';
export {
    OverlayController, type OverlayControllerEvents, type OverlayTask, type OverlayDialog,
    type OverlayDialogType, type DialogSettingsProvider, DefaultDialogSettingsProvider,
} from './editor/overlayController';
export {
    type SerializedDiagram, type SerializedLayout, type SerializedLinkOptions,
    type SerializedElement, type SerializableElementCell, type ElementFromJsonOptions,
    type SerializedLink, type SerializableLinkCell, type LinkFromJsonOptions,
} from './editor/serializedDiagram';
export { useProvidedEntities, type UseProvidedEntitiesResult } from './editor/useProvidedEntities';
export { ValidationState, type ElementValidation, type LinkValidation } from './editor/validation';
export { WithFetchStatus, type WithFetchStatusProps } from './editor/withFetchStatus';

export { animateInterval } from './paper/animateInterval';
export {
    type PaperTransform, paneTopLeft, totalPaneSize,
    HtmlPaperLayer, type HtmlPaperLayerProps,
    SvgPaperLayer, type SvgPaperLayerProps,
} from './paper/paperLayers';

export {
    BasicLink, type BasicLinkProps, LinkMarkerArrowhead, LinkMarkerCircle, LinkMarkerDiamond,
} from './templates/basicLink';
export {
    ClassicTemplate, ClassicEntity, type ClassicEntityProps,
} from './templates/classicTemplate';
export { GroupPaginator, type GroupPaginatorProps } from './templates/groupPaginator';
export {
    NoteTemplate, NoteAnnotation, NoteEntity, NoteLinkTemplate, NoteLink,
} from './templates/noteAnnotation';
export { RoundTemplate, RoundEntity, type RoundEntityProps } from './templates/roundTemplate';
export {
    StandardTemplate, StandardEntity, type StandardEntityProps,
    StandardEntityGroup, type StandardEntityGroupProps,
} from './templates/standardElement';
export {
    StandardLinkTemplate, StandardRelation,
    type StandardRelationProps, type StandardRelationLabelStyle,
    DefaultLinkTemplate, DefaultLink, type DefaultLinkProps,
} from './templates/standardLink';

export {
    AnnotationSupport, type AnnotationSupportProps, type AnnotationCommands,
} from './widgets/annotation';
export { EntitySelect, type EntitySelectProps } from './widgets/dataGraph/entitySelect';
export {
    ListElementView, type ListElementViewProps, highlightSubstring, startDragElements,
} from './widgets/dataGraph/listElementView';
export {
    ElementTypeSelect, PropertyTypeSelect, LinkTypeSelect, type SchemaTypeSelectProps,
    useProvidedElementTypes, useProvidedPropertyTypes, useProvidedLinkTypes,
} from './widgets/dataGraph/schemaTypeSelect';
export { SearchResults, type SearchResultsProps } from './widgets/dataGraph/searchResults';
export { DraggableHandle, type DraggableHandleProps } from './widgets/utility/draggableHandle';
export {
    DropdownMenu, type DropdownMenuProps, DropdownMenuItem, type DropdownMenuItemProps,
} from './widgets/utility/dropdown';
export {
    FocusGroup, useFocusGroup, type FocusGroupController,
    useFocusGroupItem, type UseFocusGroupItemResult,
} from './widgets/utility/focusGroup';
export {
    ProgressBar, type ProgressBarProps, type ProgressState,
} from './widgets/utility/progressBar';
export {
    type SearchInputStore, type SearchInputStoreEvents, type SearchInputStoreChangeValueEvent,
    type UseSearchInputStoreOptions, useSearchInputStore,
} from './widgets/utility/searchInput';
export {
    ViewportDock, type ViewportDockProps, type DockDirection,
} from './widgets/utility/viewportDock';
export { ClassTree, type ClassTreeProps } from './widgets/classTree';
export {
    Canvas, type CanvasProps, type TypedElementResolver, type TypedLinkResolver,
} from './widgets/canvas';
export {
    ConnectionsMenu, type ConnectionsMenuProps, type ConnectionsMenuCommands,
    type PropertySuggestionHandler, type PropertySuggestionParams, type PropertyScore,
} from './widgets/connectionsMenu';
export type { DialogStyleProps } from './widgets/dialog';
export {
    DropOnCanvas, type DropOnCanvasProps, type DropOnCanvasItem, type DropItemElement,
    defaultGetDroppedOnCanvasItems,
} from './widgets/dropOnCanvas';
export {
    DefaultPropertyEditor, type DefaultPropertyEditorProps, type PropertyEditorResolveInput,
} from './widgets/editorForms/defaultPropertyEditor';
export {
    EntityEditor, type EntityEditorProvidedProps,
} from './widgets/editorForms/editEntityForm';
export {
    RelationEditor, type RelationEditorProvidedProps, RelationTypeSelector,
} from './widgets/editorForms/editRelationForm';
export { Halo, type HaloProps } from './widgets/halo';
export { HaloLink, type HaloLinkProps } from './widgets/haloLink';
export {
    InstancesSearch, type InstancesSearchProps, type InstancesSearchCommands,
    type SearchCriteria, SearchPattern, type SearchPatternType, type RawSearchPattern,
    type SearchPatternError, type SearchPatternErrorItem, type SearchPatternGenerateContext,
    type SearchPatternFromJsonContext, type SearchPatternToJsonContext,
    SearchPatternAnd,
    SearchPatternOr,
    SearchPatternHasType,
    SearchPatternConnectedTo,
    SearchPatternFromValues,
    SearchPatternHasProperty,
    type SearchCriteriaOption, type SearchCriteriaRenderProps,
    SearchCriterion, SearchCriterionBlock,
    SearchCriterionAnd,
    SearchCriterionOr,
    SearchCriterionHasType,
    SearchCriterionConnectedTo,
    SearchCriterionFromValues,
    SearchCriterionHasProperty,
} from './widgets/instancesSearch';
export {
    type LinkActionContext, useLinkActionContext,
    LinkAction, type LinkActionProps, type LinkActionStyleProps,
    LinkActionSpinner, type LinkActionSpinnerProps,
    LinkActionEdit, type LinkActionEditProps,
    LinkActionDelete, type LinkActionDeleteProps,
    LinkActionMoveEndpoint, type LinkActionMoveEndpointProps,
    LinkActionRename, type LinkActionRenameProps,
} from './widgets/linkAction';
export { LinkTypesToolbox, type LinkTypesToolboxProps } from './widgets/linksToolbox';
export { Navigator, type NavigatorProps } from './widgets/navigator';
export { Selection, type SelectionProps } from './widgets/selection';
export {
    SelectionAction, type SelectionActionProps, type SelectionActionStyleProps,
    SelectionActionSpinner, type SelectionActionSpinnerProps,
    SelectionActionRemove, type SelectionActionRemoveProps,
    SelectionActionZoomToFit, type SelectionActionZoomToFitProps,
    SelectionActionLayout, type SelectionActionLayoutProps,
    SelectionActionExpand, type SelectionActionExpandProps,
    SelectionActionAnchor, type SelectionActionAnchorProps,
    SelectionActionConnections, type SelectionActionConnectionsProps,
    SelectionActionAddToFilter, type SelectionActionAddToFilterProps,
    SelectionActionGroup, type SelectionActionGroupProps,
    SelectionActionEstablishLink, type SelectionActionEstablishLinkProps,
    SelectionActionAnnotate, type SelectionActionAnnotateProps,
} from './widgets/selectionAction';
export { Toolbar,type  ToolbarProps } from './widgets/toolbar';
export {
    ToolbarAction, type ToolbarActionProps, type ToolbarActionStyleProps,
    ToolbarActionOpen, type ToolbarActionOpenProps,
    ToolbarActionSave, type ToolbarActionSaveProps,
    ToolbarActionClearAll, type ToolbarActionClearAllProps,
    ToolbarActionExport, type ToolbarActionExportProps,
    ToolbarActionUndo, type ToolbarActionUndoProps,
    ToolbarActionRedo, type ToolbarActionRedoProps,
    ToolbarActionLayout, type ToolbarActionLayoutProps,
    ToolbarLanguageSelector, type ToolbarLanguageSelectorProps, type WorkspaceLanguage,
} from './widgets/toolbarAction';
export {
    UnifiedSearch, type UnifiedSearchProps, type UnifiedSearchCommands, type UnifiedSearchSection,
    type UnifiedSearchSectionProvidedContext, useUnifiedSearchSection,
    SearchSectionElementTypes,
    SearchSectionEntities,
    SearchSectionLinkTypes,
} from './widgets/unifiedSearch';
export {
    VisualAuthoring, type VisualAuthoringProps, type VisualAuthoringCommands,
    type AuthoredEntityContext, useAuthoredEntity,
    type PropertyEditor, type PropertyEditorOptions,
    type DragEditOperation, type DragEditConnect, type DragEditMoveEndpoint,
} from './widgets/visualAuthoring';
export { ZoomControl, type ZoomControlProps } from './widgets/zoomControl';

export {
    ClassicWorkspace, type ClassicWorkspaceProps,
    ClassicToolbar, type ClassicToolbarProps,
} from './workspace/classicWorkspace';
export { DefaultWorkspace, type DefaultWorkspaceProps } from './workspace/defaultWorkspace';
export {
    WorkspaceProvider, DefaultRenameLinkProvider,
    type CreateWorkspaceParams, type TrackedWorkspaceContext, createWorkspace, 
    type LoadedWorkspace, type LoadedWorkspaceParams, useLoadedWorkspace,
} from './workspace/workspaceProvider';
export {
    WorkspaceContext, WorkspaceEventKey, type WorkspacePerformLayoutParams,
    type ProcessedTypeStyle, useWorkspace,
} from './workspace/workspaceContext';
export { Workspace, type WorkspaceProps } from './workspace/workspaceWrapper';
export {
    CommandBusTopic,
    AnnotationTopic, ConnectionsMenuTopic, InstancesSearchTopic, UnifiedSearchTopic,
    VisualAuthoringTopic,
} from './workspace/commandBusTopic';
export * from './workspace/workspaceLayout';
export { WorkspaceRoot, type WorkspaceRootProps } from './workspace/workspaceRoot';
