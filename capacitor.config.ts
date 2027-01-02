import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jianliao.app',
  appName: '简聊',
  webDir: 'www',
  server: {
    url: 'https://ggcc6588.github.io/jianliao/',
    cleartext: false,
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
