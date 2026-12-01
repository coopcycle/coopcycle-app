import { configureStore } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File } from 'expo-file-system';

import { clearUploadQueue } from '../taskActions';
import { SET_BASE_URL, SET_USER, logout, resetServer } from '../../App/actions';
import reducers from '../../reducers';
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

const makeStore = () =>
  configureStore({
    reducer: reducers,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: false,
        immutableCheck: false,
      }),
  });

const makeLoggedInStore = () => {
  const store = makeStore();
  store.dispatch({ type: SET_BASE_URL, payload: 'https://test.coopcycle.org' });
  store.dispatch({ type: SET_USER, payload: courier });

  return store;
};

describe('Redux | Tasks | Clearing the upload queue', () => {
  // The native module behind `File` is mocked without `delete`
  let deleted;

  beforeEach(async () => {
    deleted = [];
    Object.defineProperty(File.prototype, 'delete', {
      configurable: true,
      value: function () {
        deleted.push(this.uri);
      },
    });

    await AsyncStorage.removeItem(QUEUE_KEY);
    await UploadQueue.enqueue([
      { fileUri: 'file:///a.jpg', uploadUrl: '/api/task_images', attachTo: ['/api/tasks/1'], type: 'photo' },
      { fileUri: 'file:///b.png', uploadUrl: '/api/task_images', attachTo: ['/api/tasks/1'], type: 'signature' },
    ]);
  });

  afterEach(() => {
    delete File.prototype.delete;
  });

  test('the jobs are removed, along with their files', async () => {
    await makeStore().dispatch(clearUploadQueue());

    expect(await UploadQueue.getPending()).toHaveLength(0);
    expect(deleted).toEqual(['file:///a.jpg', 'file:///b.png']);
  });

  test('the queue is cleared when the app is pointed at another server', async () => {
    await makeLoggedInStore().dispatch(resetServer());

    expect(await UploadQueue.getPending()).toHaveLength(0);
    expect(deleted).toEqual(['file:///a.jpg', 'file:///b.png']);
  });

  test('the queue is kept on logout, for the next login on the same server', async () => {
    await makeLoggedInStore().dispatch(logout());

    expect(await UploadQueue.getPending()).toHaveLength(2);
    expect(deleted).toEqual([]);
  });
});
