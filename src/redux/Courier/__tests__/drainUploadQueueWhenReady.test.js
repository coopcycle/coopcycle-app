import { configureStore } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { drainUploadQueueWhenReady } from '../taskMiddlewares';
import { processUploadQueue } from '../taskActions';
import { SET_BASE_URL, SET_USER, appStateChanged } from '../../App/actions';
import HttpMiddleware from '../../middlewares/HttpMiddleware';
import reducers from '../../reducers';
import { httpClientService } from '../../../services/httpClientService';
import UploadQueue from '../../../services/UploadQueue';

const QUEUE_KEY = 'upload_queue';

const courier = {
  username: 'bob',
  email: 'bob@example.com',
  token: '123456',
  roles: ['ROLE_COURIER'],
  refreshToken: 'abcdef',
  enabled: true,
};

// Every client HttpMiddleware builds, in creation order
let clients = [];

// In the order of the store: the client must be (re)built by the time the
// queue is drained
const makeStore = () =>
  configureStore({
    reducer: reducers,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: false,
        immutableCheck: false,
      }).concat([drainUploadQueueWhenReady, HttpMiddleware]),
  });

// Waits for the drain the middleware started, if any
const drained = () => new Promise(resolve => setTimeout(resolve, 0));

describe('Redux | Tasks | drainUploadQueueWhenReady', () => {
  beforeEach(async () => {
    clients = [];
    httpClientService.clear();

    jest
      .spyOn(httpClientService, 'createClient')
      .mockImplementation((baseURL, token) => {
        const client = {
          token,
          getToken: () => token,
          getBaseURL: () => baseURL,
          uploadFileAsync: jest.fn().mockResolvedValue({ status: 201 }),
        };
        clients.push(client);
        httpClientService.setTestClient(client);

        return client;
      });

    await AsyncStorage.removeItem(QUEUE_KEY);
    await UploadQueue.enqueue([
      {
        fileUri: 'file:///a.jpg',
        uploadUrl: '/api/task_images',
        attachTo: ['/api/tasks/1'],
        type: 'photo',
      },
    ]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('the queue is drained once the user is authenticated, with their credentials', async () => {
    const store = makeStore();

    // How a launch goes: the server is restored, then the credentials
    store.dispatch({ type: SET_BASE_URL, payload: 'https://test.coopcycle.org' });
    store.dispatch({ type: SET_USER, payload: courier });
    await drained();

    const client = clients[clients.length - 1];
    expect(client.token).toBe('123456');
    expect(client.uploadFileAsync).toHaveBeenCalledWith(
      '/api/task_images',
      'file:///a.jpg',
      { headers: { 'X-Attach-To': '/api/tasks/1', 'X-Pod-Type': 'photo' } },
    );
    expect(await UploadQueue.getPending()).toHaveLength(0);
  });

  test('the queue is left alone while nobody is authenticated', async () => {
    const store = makeStore();

    store.dispatch({ type: SET_BASE_URL, payload: 'https://test.coopcycle.org' });
    store.dispatch(appStateChanged('active'));
    await drained();

    clients.forEach(client =>
      expect(client.uploadFileAsync).not.toHaveBeenCalled(),
    );
    expect(await UploadQueue.getPending()).toHaveLength(1);
  });

  test('the queue is drained when the app comes back to the foreground', async () => {
    const store = makeStore();

    store.dispatch({ type: SET_BASE_URL, payload: 'https://test.coopcycle.org' });
    store.dispatch({ type: SET_USER, payload: courier });
    await store.dispatch(processUploadQueue());

    const client = clients[clients.length - 1];
    client.uploadFileAsync.mockClear();

    await UploadQueue.enqueue([
      {
        fileUri: 'file:///b.jpg',
        uploadUrl: '/api/task_images',
        attachTo: ['/api/tasks/2'],
      },
    ]);

    store.dispatch(appStateChanged('background'));
    await drained();
    expect(client.uploadFileAsync).not.toHaveBeenCalled();

    store.dispatch(appStateChanged('active'));
    await drained();
    expect(client.uploadFileAsync).toHaveBeenCalledWith(
      '/api/task_images',
      'file:///b.jpg',
      { headers: { 'X-Attach-To': '/api/tasks/2' } },
    );
  });
});
