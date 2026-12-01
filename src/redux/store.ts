import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import ReduxAsyncQueue from 'redux-async-queue';
import {
  FLUSH,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
  REHYDRATE,
  persistStore,
} from 'redux-persist';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';

import Config from 'react-native-config';

import reducers from './reducers';
import BluetoothMiddleware from './middlewares/BluetoothMiddleware';
import HttpMiddleware from './middlewares/HttpMiddleware';
import NetInfoMiddleware from './middlewares/NetInfoMiddleware';
import PushNotificationMiddleware from './middlewares/PushNotificationMiddleware';
import SentryMiddleware from './middlewares/SentryMiddleware';
import {
  drainUploadQueueWhenReady,
  refetchMyTasksOnTaskListUpdated,
  ringOnTaskListUpdated,
} from './Courier/taskMiddlewares';
import CentrifugoMiddleware from './middlewares/CentrifugoMiddleware';
import { filterExpiredCarts } from './Checkout/middlewares';
import SoundMiddleware from './middlewares/SoundMiddleware';
import { notifyOnNewOrderCreated } from './Restaurant/middlewares';
import { apiSlice } from './api/slice';
import { setupListenersReactNative } from './setupListenersReactNative';
import AppStateMiddleware from './middlewares/AppStateMiddleware';
import { ApiStateMiddleware } from './api/stateMiddleware';

const middlewares = [
  ReduxAsyncQueue,
  NetInfoMiddleware,
  AppStateMiddleware,
  // Before HttpMiddleware, so the HTTP client exists when it drains the queue
  drainUploadQueueWhenReady,
  HttpMiddleware,
  apiSlice.middleware,
  ApiStateMiddleware,
  PushNotificationMiddleware,
  CentrifugoMiddleware,
  refetchMyTasksOnTaskListUpdated,
  SentryMiddleware,
  filterExpiredCarts,
  SoundMiddleware,
];

if (!Config.DEFAULT_SERVER) {
  middlewares.push(
    ...[
      // Required lazily: custom apps have no background-geolocation native
      // module, and the package throws from module scope when it is missing.
      // @see src/utils/backgroundGeolocation.ts
      require('./middlewares/GeolocationMiddleware').default,
      BluetoothMiddleware,
      notifyOnNewOrderCreated,
      ringOnTaskListUpdated,
    ],
  );
}

const middlewaresProxy = middlewaresList => {
  if (__DEV__) {
    return require('./devSetup').middlewares(middlewaresList);
  } else {
    return middlewaresList;
  }
};

const enhancersProxy = enhancersList => {
  if (__DEV__) {
    return require('./devSetup').enhancers(enhancersList);
  } else {
    return enhancersList;
  }
};

const store = configureStore({
  reducer: reducers,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: {
        // redux-persist dispatches actions carrying non-serializable function
        // payloads (register/rehydrate). Whitelist them so the dev-only
        // serializableCheck doesn't flag redux-persist's own machinery.
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(middlewaresProxy(middlewares)),
  enhancers: getDefaultEnhancers =>
    getDefaultEnhancers().concat(enhancersProxy([])),
});

// enable support for refetchOnFocus and refetchOnReconnect behaviors
// they are disabled by default and need to be enabled explicitly for each hook/action
// https://redux-toolkit.js.org/rtk-query/api/createApi#refetchonfocus
// https://redux-toolkit.js.org/rtk-query/api/setupListeners
setupListeners(store.dispatch);
setupListenersReactNative(store.dispatch, apiSlice.internalActions);

export default store;

export const persistor = persistStore(store);

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;
// Inferred type: {posts: PostsState, comments: CommentsState, users: UsersState}
export type AppDispatch = typeof store.dispatch;

// Use throughout your app instead of plain `useDispatch` and `useSelector`
export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
// TODO; replace with after migrating to react-redux v9.0
// export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
// export const useAppSelector = useSelector.withTypes<RootState>()
