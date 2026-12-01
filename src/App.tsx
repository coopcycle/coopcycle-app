import '../global.css';
import React, { createRef, useEffect } from 'react';
import { LogBox, Platform, useColorScheme } from 'react-native';

import * as Sentry from '@sentry/react-native';
import Config from 'react-native-config';

if (!__DEV__) {
  Sentry.init({
    dsn: Config.SENTRY_DSN,
  });
}

import axios from 'axios';
import { defaultHeaders } from './utils/headers';

for (const [key, value] of Object.entries(defaultHeaders())) {
  axios.defaults.headers.common[key] = value;
}

import tracker from './analytics/Tracker';
import { UIProvider } from './providers/UIProvider';

import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller'

import { I18nextProvider } from 'react-i18next';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import KeyboardManager from 'react-native-keyboard-manager';

// import i18n first
import i18n from './i18n';

import Root from './navigation/Loading';
import { linkingPrefixes } from './navigation/constants';

import NotificationHandler from './components/NotificationHandler';
import Spinner from './components/Spinner';
import { setCurrentRoute } from './redux/App/actions';
import store, { persistor } from './redux/store';
import BackgroundFetch from 'react-native-background-fetch';
import { processUploadQueue } from './redux/Courier/taskActions';

import DropdownAlert from 'react-native-dropdownalert';
import DropdownHolder from './DropdownHolder';

import { QueryClient, QueryClientProvider } from 'react-query';
import {
  DatadogLogger,
  DatadogWrapper,
  navigationContainerOnReady,
} from './Datadog';
import { navigationRef } from './NavigationHolder';
import FullScreenLoadingIndicator from './navigation/FullScreenLoadingIndicator';
import RootView from './navigation/RootView';
import {
  AccountRegisterConfirmScreen,
  AccountResetPasswordNewPasswordScreen,
} from './navigation/navigators/AccountNavigator';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

if (Platform.OS === 'ios') {
  KeyboardManager.setEnable(false);
  KeyboardManager.setEnableAutoToolbar(false);
  KeyboardManager.setToolbarPreviousNextButtonEnable(false);
}

// The line below doesn't work..! `Config.APP_ENV` is always `undefined` unless you manually define it at your `.env` file
if (Config.APP_ENV === 'test') {
  LogBox.ignoreAllLogs(true);
}

LogBox.ignoreLogs([
  'Open debugger to view warnings',
  'Warning: isMounted(...) is deprecated in plain JavaScript React classes.',
  'Module RCTImageLoader requires main queue setup',
  'Module RCTBackgroundGeolocation requires main queue setup',
  // @see https://github.com/invertase/react-native-firebase/issues/1446
  'Require cycle:',
  // react-native-camera
  'has been renamed, and is not recommended for use',
  'Accessing view manager configs directly off UIManager',
  'VirtualizedLists should never be nested',
  'SSRProvider',
  // https://docs.swmansion.com/react-native-reanimated/docs/guides/troubleshooting/#reduced-motion-setting-is-enabled-on-this-device
  'Reduced motion setting is enabled on this device',
  'React Native Firebase namespaced API',
  'global process.env.EXPO_OS is not defined',
  'A non-serializable value was detected in an action',
]);

const routeNameRef = createRef();

function getCurrentRoute() {
  return navigationRef.current?.getCurrentRoute();
}

function onReady() {
  routeNameRef.current = getCurrentRoute()?.name;
  navigationContainerOnReady(navigationRef);
}

/**
 * @see https://reactnavigation.org/docs/screen-tracking
 */
function onNavigationStateChange(prevState, currentState) {
  const previousRouteName = routeNameRef.current;
  const currentRoute = getCurrentRoute();
  const currentRouteKey = currentRoute?.key;
  const currentRouteName = currentRoute?.name;

  if (previousRouteName !== currentRouteName) {
    store.dispatch(setCurrentRoute(currentRouteName));
    DatadogLogger.info(
      `Starting View “${currentRouteName}” #${currentRouteKey}`,
    );
  }

  routeNameRef.current = currentRouteName;
}

// https://reactnavigation.org/docs/5.x/configuring-links/

const config = {
  screens: {
    AccountNav: {
      screens: {
        [AccountRegisterConfirmScreen]: 'register/confirm/:token',
        [AccountResetPasswordNewPasswordScreen]: 'resetting/reset/:token',
        // todo: this path seems broken, I don't see `AccountOrders` in the `AccountNav` navigator
        AccountOrders: {
          screens: {
            AccountOrder: 'order/confirm/:hashid',
          },
        },
      },
    },
    CheckoutNav: {
      screens: {
        CheckoutSubmitOrder: {
          screens: {
            CheckoutPaygreenReturn: 'paygreen/return',
            CheckoutPaygreenCancel: 'paygreen/cancel',
          }
        }
      },
    },
  },
};

const linking = {
  prefixes: linkingPrefixes,
  config,
};

const App = () => {
  const colorScheme = useColorScheme();

  const queryClient = new QueryClient();

  useEffect(() => {
    // https://support.count.ly/hc/en-us/articles/360037813231-React-Native-Bridge-#implementation
    // We will need to call two methods (init and start) in order to set up our SDK.
    // You may also like to specify other parameters at this step (i.e. whether logging will be used).
    // These methods should only be called once during the app's lifecycle and should be done as early as possible.
    // Your main App component's componentDidMountmethod may be a good place.
    tracker.init();

    // Uploads left over from a previous session are not drained from here:
    // the HTTP client does not exist yet. See `drainUploadQueueWhenReady`.

    // Register OS-level background task to retry pending uploads when the app
    // is backgrounded or killed. stopOnTerminate: false + startOnBoot: true
    // ensures Android reschedules the job even after the app is force-killed.
    BackgroundFetch.configure(
      { minimumFetchInterval: 15, stopOnTerminate: false, startOnBoot: true },
      async taskId => {
        await store.dispatch(processUploadQueue());
        BackgroundFetch.finish(taskId);
      },
      taskId => {
        BackgroundFetch.finish(taskId);
      },
    );
  }, []);

  return (
    <DatadogWrapper>
      <Provider store={store}>
        <UIProvider>
          <PersistGate
            loading={
              <FullScreenLoadingIndicator debugHint="Initialising the Redux state ..." />
            }
            persistor={persistor}>
            <I18nextProvider i18n={i18n}>
              <QueryClientProvider client={queryClient}>
                <SafeAreaProvider>
                  {/*
                  RootView owns the GestureHandlerRootView, and
                  BottomSheetModalProvider has to sit inside it: modal sheets are
                  teleported to its host, so a host outside the gesture root (or
                  outside the Redux/i18n providers) breaks their gestures and
                  their hooks.
                  */}
                  <RootView>
                    <BottomSheetModalProvider>
                      {/*
                      We have to use statusBarTranslucent = true on Android >= 35,
                      or it will add an extra top padding
                      https://kirillzyusko.github.io/react-native-keyboard-controller/docs/api/keyboard-provider
                      https://medium.com/@thakor.sunil/android-14-api-35-how-to-fix-status-bar-navigation-bar-color-issues-5cd307273344
                      */}
                      <KeyboardProvider enabled={false} statusBarTranslucent={Platform.OS === 'android' && Platform.Version >= 35}>
                        <NavigationContainer
                          ref={navigationRef}
                          linking={linking}
                          onReady={onReady}
                          onStateChange={onNavigationStateChange}
                          theme={colorScheme === 'dark' ? DarkTheme : DefaultTheme}
                          navigationInChildEnabled>
                          <Root />
                        </NavigationContainer>
                      </KeyboardProvider>
                      <Spinner />
                      <DropdownAlert
                        ref={ref => {
                          DropdownHolder.setDropdown(ref);
                        }}
                      />
                      <NotificationHandler />
                    </BottomSheetModalProvider>
                  </RootView>
                </SafeAreaProvider>
              </QueryClientProvider>
            </I18nextProvider>
          </PersistGate>
        </UIProvider>
      </Provider>
    </DatadogWrapper>
  );
};

export default App;
