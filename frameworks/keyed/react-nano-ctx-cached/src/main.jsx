import { createContext, memo, useContext, useMemo, useReducer, useRef } from 'react';
import { createRoot } from 'react-dom/client';

const random = (max) => Math.round(Math.random() * 1000) % max;

const A = ["pretty", "large", "big", "small", "tall", "short", "long", "handsome", "plain", "quaint", "clean",
  "elegant", "easy", "angry", "crazy", "helpful", "mushy", "odd", "unsightly", "adorable", "important", "inexpensive",
  "cheap", "expensive", "fancy"];
const C = ["red", "yellow", "blue", "green", "pink", "brown", "purple", "brown", "white", "black", "orange"];
const N = ["table", "chair", "house", "bbq", "desk", "car", "pony", "cookie", "sandwich", "burger", "pizza", "mouse",
  "keyboard"];

let nextId = 1;

const buildData = (count) => {
  const data = new Array(count);

  for (let i = 0; i < count; i++) {
    data[i] = {
      id: nextId++,
      label: `${A[random(A.length)]} ${C[random(C.length)]} ${N[random(N.length)]}`,
    };
  }

  return data;
};

const initialState = { data: [], selected: 0 };

const listReducer = (state, action) => {
  const { data, selected } = state;

  switch (action.type) {
    case 'RUN':
      return { data: buildData(1000), selected: 0 };
    case 'RUN_LOTS':
      return { data: buildData(10000), selected: 0 };
    case 'ADD':
      return { data: data.concat(buildData(1000)), selected };
    case 'UPDATE': {
      const newData = data.slice(0);

      for (let i = 0; i < newData.length; i += 10) {
        const r = newData[i];

        newData[i] = { id: r.id, label: r.label + " !!!" };
      }

      return { data: newData, selected };
    }
    case 'CLEAR':
      return { data: [], selected: 0 };
    case 'SWAP_ROWS':
      const newdata = [...data];
      if (data.length > 998) {
        const d1 = newdata[1];
        const d998 = newdata[998];
        newdata[1] = d998;
        newdata[998] = d1;
      }
      return { data: newdata, selected };
    case 'REMOVE': {
      const idx = data.findIndex((d) => d.id === action.id);

      return { data: [...data.slice(0, idx), ...data.slice(idx + 1)], selected };
    }
    case 'SELECT':
      return { data, selected: action.id };
    default:
      return state;
  }
};

const DataContext = createContext();
const ItemContext = createContext();
const StateContext = createContext();
const DispatchContext = createContext();
const IsSelectedContext = createContext();

function DataProvider(props) {
  const [{ data, selected }, dispatch] = useReducer(listReducer, initialState);
  return <DataContext.Provider value={data}>
    <DispatchContext.Provider value={dispatch}>
      <StateContext.Provider value={selected}>
        {props.children}
      </StateContext.Provider>
    </DispatchContext.Provider>
  </DataContext.Provider>
}

function useCachedItemProvider(children) {
  const lastChildren = useRef();
  const cache = useRef(new WeakMap());

  if (lastChildren.current !== children) {
    lastChildren.current = children;
    cache.current = new WeakMap();
  }

  return function getCached(item) {
    if (!cache.current.has(item)) {
      const provider = <ItemContext.Provider value={item} key={item.id}>
        {children}
      </ItemContext.Provider>;
      cache.current.set(item, provider);
      return provider;
    }
    return cache.current.get(item);
  }
}

function ArrayOutput(props) {
  const data = useContext(DataContext);
  const getItemProvider = useCachedItemProvider(props.children);

  return <>
    {data.map(item => getItemProvider(item))}
  </>
}

function IsSelectedProvider(props) {
  const selected = useContext(StateContext);
  const item = useContext(ItemContext);
  const isSelected = selected === item.id;
  return useMemo(() => <IsSelectedContext.Provider value={isSelected}>
    {props.children}
  </IsSelectedContext.Provider>, [isSelected, props.children]);
}


function Tr(props) {
  const selected = useContext(IsSelectedContext);
  return useMemo(() => <tr className={selected ? "danger" : ""}>{props.children}</tr>, [selected, props.children]);
}

function ItemId() {
  const item = useContext(ItemContext);
  return useMemo(() => <td className="col-md-1">{item.id}</td>, [item]);
}

function Select() {
  const item = useContext(ItemContext);
  const dispatch = useContext(DispatchContext);
  return useMemo(() => <a onClick={() => dispatch({ type: 'SELECT', id: item.id })}>{item.label}</a>, [item, dispatch]);
}

function Remove() {
  const item = useContext(ItemContext);
  const dispatch = useContext(DispatchContext);
  return useMemo(() => <a onClick={() => dispatch({ type: 'REMOVE', id: item.id })}>
    <span className="glyphicon glyphicon-remove" aria-hidden="true" />
  </a>, [item, dispatch]);
}


const Button = ({ id, cb, title }) => (
  <div className="col-sm-6 smallpad">
    <button type="button" className="btn btn-primary btn-block" id={id} onClick={cb}>{title}</button>
  </div>
);


function Jumbotron() {
  const dispatch = useContext(DispatchContext);
  return <div className="jumbotron">
    <div className="row">
      <div className="col-md-6">
        <h1>React Micro Context</h1>
      </div>
      <div className="col-md-6">
        <div className="row">
          <Button id="run" title="Create 1,000 rows" cb={() => dispatch({ type: 'RUN' })} />
          <Button id="runlots" title="Create 10,000 rows" cb={() => dispatch({ type: 'RUN_LOTS' })} />
          <Button id="add" title="Append 1,000 rows" cb={() => dispatch({ type: 'ADD' })} />
          <Button id="update" title="Update every 10th row" cb={() => dispatch({ type: 'UPDATE' })} />
          <Button id="clear" title="Clear" cb={() => dispatch({ type: 'CLEAR' })} />
          <Button id="swaprows" title="Swap Rows" cb={() => dispatch({ type: 'SWAP_ROWS' })} />
        </div>
      </div>
    </div>
  </div>
}

function Main() {
  return <div className="container">
    <DataProvider>
      <Jumbotron />
      <table className="table table-hover table-striped test-data">
        <tbody>
          <ArrayOutput>
            <IsSelectedProvider>
              <Tr>
                <ItemId />
                <td className="col-md-4">
                  <Select />
                </td>
                <td className="col-md-1">
                  <Remove />
                </td>
                <td className="col-md-6" />
              </Tr>
            </IsSelectedProvider>
          </ArrayOutput>
        </tbody>
      </table>
      <span className="preloadicon glyphicon glyphicon-remove" aria-hidden="true" />
    </DataProvider>
  </div>
}

createRoot(document.getElementById("main")).render(<Main />);
