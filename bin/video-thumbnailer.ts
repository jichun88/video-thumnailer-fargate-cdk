#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib/core';
import { VideoThumbnailerStack } from '../lib/video-thumbnailer-stack';

const app = new cdk.App();
new VideoThumbnailerStack(app, 'VideoThumbnailerStack', {
  env: { 
    account: process.env.CDK_DEFAULT_ACCOUNT, 
    region: 'ap-northeast-2'
  }
});
