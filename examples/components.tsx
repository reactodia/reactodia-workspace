import cx from 'clsx';
import * as React from 'react';
import * as N3 from 'n3';

import * as Reactodia from '../src/workspace';
import {
    SearchInput, useSearchInputStore,
} from '../src/widgets/utility/searchInput';

import { mountOnLoad } from './resources/common';

import SPARKLE_ICON from '@vscode/codicons/src/icons/sparkle.svg';

import styles from './components.module.css';

const GRAPH_DATA =
    'https://raw.githubusercontent.com/reactodia/reactodia-workspace/' +
    'master/examples/resources/orgOntology.ttl';

const Layouts = Reactodia.defineLayoutWorker(() => new Worker(
    new URL('../src/layout.worker.ts', import.meta.url),
    {type: 'module'}
));

function ComponentsExample() {
    const {defaultLayout} = Reactodia.useWorker(Layouts);
    const [workspace] = React.useState(() => Reactodia.createWorkspace({
        defaultLayout,
    }));

    const {onMount} = Reactodia.useLoadedWorkspace(async ({context, signal}) => {
        const {model} = context;
        // Fetch graph data to use as underlying data source
        const response = await fetch(GRAPH_DATA, {signal});
        const graphData = new N3.Parser().parse(await response.text());
        const dataProvider = new Reactodia.RdfDataProvider({acceptBlankNodes: false});
        dataProvider.addGraph(graphData);

        // Create empty diagram and put owl:Class entities with links between them
        await model.createNewDiagram({dataProvider, signal});
    }, []);

    return (
        <Reactodia.WorkspaceProvider workspace={workspace}
            onMount={onMount}>
            <Reactodia.WorkspaceRoot className={styles.workspace}>
                <h2>Storybook-like internal playground</h2>
                <h3>Button sizing</h3>
                <ButtonSizing />
                <h3>Input sizing</h3>
                <InputSizing />
                <h3>Progress bars</h3>
                <ProgressBars />
            </Reactodia.WorkspaceRoot>
        </Reactodia.WorkspaceProvider>
    );
}

function ButtonSizing() {
    const iconStyle = { '--icon-url': `url("${SPARKLE_ICON}")` } as React.CSSProperties;
    const buttons = (
        <>
            <button className={cx('reactodia-btn reactodia-btn-default', styles.button)}>
                <div className={styles.icon} style={iconStyle} />
            </button>
            <button className={cx('reactodia-btn reactodia-btn-default', styles.button)}>
                <div className={styles.icon} style={iconStyle} />
                Icon + label
            </button>
            <button className={cx('reactodia-btn reactodia-btn-default', styles.button)}>
                Only label
            </button>
        </>
    );
    return (
        <div className={styles.list}>
            <div className={styles.row}>
                {buttons}
            </div>
            <div className='reactodia-btn-group'>
                {buttons}
            </div>
            <div className='reactodia-btn-group reactodia-btn-group-sm'>
                {buttons}
            </div>
            <div className='reactodia-btn-group reactodia-btn-group-s'>
                {buttons}
            </div>
            <div className='reactodia-btn-group reactodia-btn-group-xs'>
                {buttons}
            </div>
        </div>
    )
}

function InputSizing() {
    const {model} = Reactodia.useWorkspace();
    const dataProvider = Reactodia.useObservedProperty(
        model.events,
        'loadingSuccess',
        () => model.dataProvider
    );
    
    const store = useSearchInputStore({initialValue: 'Test value!'});

    const [entityIris, setEntityIris] = React.useState((): readonly Reactodia.ElementIri[] => [
        'http://www.w3.org/ns/org#Organization',
    ]);
    const {data: entityData} = Reactodia.useProvidedEntities(dataProvider, entityIris);
    const entities = React.useMemo(() => Array.from(entityData.values()), [entityData]);

    const [elementTypeIris, setElementTypeIris] =
        React.useState<readonly Reactodia.ElementTypeIri[]>(
            ['http://www.w3.org/ns/org#ChangeEvent']
        );
    const elementTypes = Reactodia.useProvidedElementTypes(elementTypeIris);

    const [propertyTypeIris, setPropertyTypeIris] =
        React.useState<readonly Reactodia.PropertyTypeIri[]>(
            ['http://www.w3.org/ns/org#location']
        );
    const propertyTypes = Reactodia.useProvidedPropertyTypes(propertyTypeIris);

    const [linkTypeIris, setLinkTypeIris] =
        React.useState<readonly Reactodia.LinkTypeIri[]>(
            ['http://www.w3.org/ns/org#location']
        );
    const linkTypes = Reactodia.useProvidedLinkTypes(linkTypeIris);

    return (
        <div className={styles.list}>
            <SearchInput store={store} sizeVariant='m' />
            <SearchInput store={store} sizeVariant='s' />
            <Reactodia.EntitySelect selected={entities}
                setSelected={update => setEntityIris(update(entities).map(m => m.id))}
                sizeVariant='m'
            />
            <div className={styles.rowEqual}>
                <Reactodia.EntitySelect selected={entities}
                    selectedStatus='loading'
                    setSelected={update => setEntityIris(update(entities).map(m => m.id))}
                    sizeVariant='m'
                />
                <Reactodia.EntitySelect selected={entities}
                    selectedStatus='error'
                    setSelected={update => setEntityIris(update(entities).map(m => m.id))}
                    sizeVariant='m'
                />
            </div>
            <Reactodia.EntitySelect selected={entities}
                setSelected={update => setEntityIris(update(entities).map(m => m.id))}
                sizeVariant='s'
            />
            <div className={styles.rowEqual}>
                <Reactodia.ElementTypeSelect selected={elementTypes}
                    setSelected={next => setElementTypeIris(next.map(item => item.id))}
                    sizeVariant='m'
                />
                <Reactodia.PropertyTypeSelect selected={propertyTypes}
                    setSelected={next => setPropertyTypeIris(next.map(item => item.id))}
                    sizeVariant='m'
                />
                <Reactodia.LinkTypeSelect selected={linkTypes}
                    setSelected={next => setLinkTypeIris(next.map(item => item.id))}
                    sizeVariant='m'
                />
            </div>
            <div className={styles.rowEqual}>
                <Reactodia.ElementTypeSelect selected={elementTypes}
                    setSelected={next => setElementTypeIris(next.map(item => item.id))}
                    sizeVariant='s'
                />
                <Reactodia.PropertyTypeSelect selected={propertyTypes}
                    setSelected={next => setPropertyTypeIris(next.map(item => item.id))}
                    sizeVariant='s'
                />
                <Reactodia.LinkTypeSelect selected={linkTypes}
                    setSelected={next => setLinkTypeIris(next.map(item => item.id))}
                    sizeVariant='s'
                />
            </div>
        </div>
    );
}

function ProgressBars() {
    return (
        <div className={styles.list}>
            <div className={styles.rowEqual}>
                <Reactodia.ProgressBar state='none' title='Hidden' />
                <Reactodia.ProgressBar state='loading' title='Loading' />
                <Reactodia.ProgressBar state='error' title='Error' />
                <Reactodia.ProgressBar state='completed' title='Completed' />
            </div>
            <div className={styles.rowEqual}>
                <Reactodia.ProgressBar state='none' title='Hidden' height={40} />
                <Reactodia.ProgressBar state='loading' title='Loading' height={40} />
                <Reactodia.ProgressBar state='error' title='Error' height={40} />
                <Reactodia.ProgressBar state='completed' title='Completed' height={40} />
            </div>
            {Array.from({length: 6}, (_, i) => (
                <Reactodia.ProgressBar key={i}
                    state='loading'
                    title={`Loading ${i * 20}%`}
                    percent={i * 20}
                />
            ))}
        </div>
    );
}

mountOnLoad(<ComponentsExample />);
