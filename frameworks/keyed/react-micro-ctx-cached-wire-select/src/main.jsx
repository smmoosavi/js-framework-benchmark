import { useSelector, useWire, useWireValue } from '@forminator/react-wire';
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

const listReducer = (data$, selected$, action) => {
  switch (action.type) {
    case 'RUN':
      data$.setValue(buildData(1000));
      selected$.setValue(0);
      return
    case 'RUN_LOTS':
      data$.setValue(buildData(10000));
      selected$.setValue(0);
      return
    case 'ADD':
      data$.setValue(data$.getValue().concat(buildData(1000)));
      return
    case 'UPDATE': {
      const data = data$.getValue();
      const newData = data.slice(0);

      for (let i = 0; i < newData.length; i += 10) {
        const r = newData[i];

        newData[i] = { id: r.id, label: r.label + " !!!" };
      }

      data$.setValue(newData);
      return;
    }
    case 'CLEAR':
      data$.setValue([]);
      selected$.setValue(0);
      return;
    case 'SWAP_ROWS':
      const data = data$.getValue();
      const newdata = [...data];
      if (data.length > 998) {
        const d1 = newdata[1];
        const d998 = newdata[998];
        newdata[1] = d998;
        newdata[998] = d1;
      }
      data$.setValue(newdata);
      return;
    case 'REMOVE': {
      const data = data$.getValue();
      const idx = data.findIndex((d) => d.id === action.id);
      data$.setValue([...data.slice(0, idx), ...data.slice(idx + 1)]);
      return;
    }
    case 'SELECT':
      selected$.setValue(action.id);
      return
    default:
      return;
  }
};

function useDispatcher(data$, selected$) {
  return (action) => listReducer(data$, selected$, action)
}

const DataContext = createContext();
const ItemContext = createContext();
const StateContext = createContext();
const DispatchContext = createContext();

function DataProvider(props) {
  const selected$ = useWire(null, 0)
  const data$ = useWire(null, [])
  const dispatch = useDispatcher(data$, selected$);
  return <DataContext.Provider value={data$}>
    <DispatchContext.Provider value={dispatch}>
      <StateContext.Provider value={selected$}>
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
  const data$ = useContext(DataContext);
  const data = useWireValue(data$);
  const getItemProvider = useCachedItemProvider(props.children);

  return <>
    {data.map(item => getItemProvider(item))}
  </>
}

function Row() {
  const item = useContext(ItemContext);
  const selected$ = useContext(StateContext);
  const isSelected$ = useSelector({
    get({ get }) {
      const selected = get(selected$);
      return selected === item.id;
    }
  })
  const isSelected = useWireValue(isSelected$);
  const dispatch = useContext(DispatchContext);
  return <tr className={isSelected ? "danger" : ""}>
    <td className="col-md-1">{item.id}</td>
    <td className="col-md-4">
      <a onClick={() => dispatch({ type: 'SELECT', id: item.id })}>{item.label}</a>
    </td>
    <td className="col-md-1">
      <a onClick={() => dispatch({ type: 'REMOVE', id: item.id })}>
        <span className="glyphicon glyphicon-remove" aria-hidden="true" />
      </a>
    </td>
    <td className="col-md-6" />
  </tr>;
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
            <Row />
          </ArrayOutput>
        </tbody>
      </table>
      <span className="preloadicon glyphicon glyphicon-remove" aria-hidden="true" />
    </DataProvider>
  </div>
}

createRoot(document.getElementById("main")).render(<Main />);
