import * as React from 'react';
import * as N3 from 'n3';

import * as Reactodia from '../src/workspace';

import { ExampleToolbarMenu, mountOnLoad, tryLoadLayoutFromLocalStorage } from './resources/common';

import TURTLE_DATA from './resources/orgOntology.ttl?raw';

const Layouts = Reactodia.defineLayoutWorker(() => new Worker(
    new URL('../src/layout.worker.ts', import.meta.url),
    {type: 'module'}
));

function RdfExample() {
    const {defaultLayout} = Reactodia.useWorker(Layouts);
    const [workspace] = React.useState(() => Reactodia.createWorkspace({
        defaultLayout,
    }));

    const [turtleData, setTurtleData] = React.useState(TURTLE_DATA);
    const {onMount} = Reactodia.useLoadedWorkspace(async ({context, signal}) => {
        const {model, overlay, getCommandBus} = context;

        const dataProvider = new Reactodia.RdfDataProvider();
        try {
            dataProvider.addGraph(new N3.Parser().parse(turtleData));
        } catch (err) {
            throw new Error('Error parsing RDF graph data', {cause: err});
        }
    
        const diagram = tryLoadLayoutFromLocalStorage();
        await model.importLayout({
            diagram,
            dataProvider,
            validateLinks: true,
            signal,
        });

        if (!diagram) {
            showAddEntitiesDialog({
                overlay,
                onClose: () => {
                    if (model.elements.length === 0) {
                        getCommandBus(Reactodia.UnifiedSearchTopic)
                            .trigger('focus', {sectionKey: 'elementTypes'});
                    }
                },
            });
        }
    }, [turtleData]);

    return (
        <Reactodia.WorkspaceProvider workspace={workspace}
            onMount={onMount}>
            <Reactodia.DefaultWorkspace
                menu={
                    <>
                        <ToolbarActionOpenTurtleGraph onOpen={setTurtleData} />
                        <ToolbarActionAddEntities />
                        <ExampleToolbarMenu />
                    </>
                }
                languages={[
                    {code: 'de', label: 'Deutsch'},
                    {code: 'en', label: 'English'},
                    {code: 'es', label: 'Español'},
                    {code: 'fr', label: 'Français'},
                    {code: 'hi', label: 'हिन्दी'},
                    {code: 'it', label: 'Italiano'},
                    {code: 'ja', label: '日本語'},
                    {code: 'pt', label: 'português'},
                    {code: 'ru', label: 'Русский'},
                    {code: 'zh', label: '汉语'},
                ]}
            />
        </Reactodia.WorkspaceProvider>
    );
}

function ToolbarActionOpenTurtleGraph(props: {
    onOpen: (turtleText: string) => void;
}) {
    const {onOpen} = props;
    return (
        <Reactodia.ToolbarActionOpen
            fileAccept='.ttl'
            onSelect={async file => {
                const turtleText = await file.text();
                onOpen(turtleText);
            }}>
            Load RDF (Turtle) data
        </Reactodia.ToolbarActionOpen>
    );
}

function ToolbarActionAddEntities() {
    const {overlay} = Reactodia.useWorkspace();
    return (
        <Reactodia.ToolbarAction
            onSelect={() => showAddEntitiesDialog({overlay})}>
            Add entities to the canvas
        </Reactodia.ToolbarAction>
    );
}

function showAddEntitiesDialog(options: {
    overlay: Reactodia.OverlayController;
    onClose?: () => void;
}) {
    const {overlay, onClose} = options;
    overlay.showDialog({
        style: {
            caption: 'Add entities to the canvas',
            defaultSize: {width: 360, height: 400},
        },
        content: <AddEntitiesOfTypesDialog />,
        onClose,
    });
}

function AddEntitiesOfTypesDialog() {
    const {model, overlay, performLayout} = Reactodia.useWorkspace();

    const [elementTypeIris, setElementTypeIris] =
        React.useState<readonly Reactodia.ElementTypeIri[]>([]);
    const elementTypes = Reactodia.useProvidedElementTypes(elementTypeIris);

    const [limit, setLimit] = React.useState(1000);

    const placeEntities = async () => {
        if (elementTypeIris.length > 0) {
            const task = overlay.startTask({title: 'Searching for entities...'});
            let items: Reactodia.DataProviderLookupItem[] | undefined;
            try {
                const pattern: Reactodia.LookupPattern = {
                    type: 'or',
                    patterns: elementTypes.map((type): Reactodia.LookupPattern => ({
                        type: 'hasType',
                        elementType: type.id,
                    })),
                };
                items = await model.dataProvider.lookup({
                    pattern,
                    limit: limit === 0 ? null : limit,
                });
            } catch (err) {
                task.setError(err);
            } finally {
                task.end();
            }

            if (items && items.length > 0) {
                const task = overlay.startTask({title: 'Loading entity data...'});
                const elements = new Set<Reactodia.Element>();
                try {
                    for (const {element} of items) {
                        elements.add(model.createElement(element.id));
                    }
                    await model.requestData();
                } catch (err) {
                    task.setError(err);
                } finally {
                    task.end();
                }

                await performLayout({animate: false, selectedElements: elements});
            }
        }
    };

    return (
        <div className='reactodia-form'>
            <div className='reactodia-form__body reactodia-scrollable'>
                <div className='reactodia-form__control-row'>
                    <p>Select types of entities to place on the canvas:</p>
                    <Reactodia.ElementTypeSelect selected={elementTypes}
                        setSelected={next => setElementTypeIris(next.map(item => item.id))}
                        inputProps={{autoFocus: true}}
                    />
                </div>
                <div className='reactodia-form__control-row'>
                    <label htmlFor='limit'>Limit</label>
                    <input id='limit'
                        type='number'
                        className='reactodia-form-control'
                        placeholder='Maximum entity count to place'
                        value={limit}
                        onChange={e => {
                            const nextLimit = Number(e.currentTarget.value);
                            if (Number.isFinite(nextLimit) && nextLimit >= 0) {
                                setLimit(nextLimit);
                            }
                        }}
                    />
                </div>
            </div>
            <div className='reactodia-form__controls'>
                <button className='reactodia-btn reactodia-btn-primary'
                    type='button'
                    onClick={async () => {
                        overlay.hideDialog();
                        await placeEntities();
                    }}>
                    {elementTypes.length > 0 ? 'Place entities' : 'Start with empty canvas'}
                </button>
            </div>
        </div>
    );
}

mountOnLoad(<RdfExample />);
