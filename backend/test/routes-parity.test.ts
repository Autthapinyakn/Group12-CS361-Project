// The HTTP API routes in infra/app.yaml must be exactly the routes the Lambda router serves, with
// the same public/private split. A route missing from the template returns 404 from API Gateway;
// a route marked public in the template but private in code would skip the JWT authorizer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'fs';
import path from 'path';
import { routes } from '../src/functions/api';

const template = readFileSync(path.join(__dirname, '..', '..', 'infra', 'app.yaml'), 'utf8');

function templateRoutes() {
  const out: string[] = [];
  const re = /Type: HttpApi, Properties: \{ ApiId: !Ref HttpApi, Path: '?([^,']+)'?, Method: (\w+)(, Auth: \{ Authorizer: NONE \})? \}/g;
  for (const m of template.matchAll(re)) out.push(`${m[2]} ${m[1]} ${m[3] ? 'public' : 'private'}`);
  return out.sort();
}

test('infra/app.yaml routes match the router (method, path, public/private)', () => {
  const fromCode = routes.map((r) => `${r.method} ${r.path} ${r.auth ? 'private' : 'public'}`).sort();
  assert.ok(fromCode.length > 0);
  assert.deepEqual(templateRoutes(), fromCode);
});

test('template creates no IAM resources (Learner Lab allows LabRole only)', () => {
  const body = template.slice(template.indexOf('\nParameters:')); // skip the Description prose
  assert.doesNotMatch(body, /AWS::IAM::/);
  assert.doesNotMatch(body, /DeploymentPreference|ScheduleV2|Type: ScheduleV2/);
  // Every function brings its own role (LabRole), so SAM never generates one.
  const functions = body.split(/\n  (?=\w+:\n    Type: )/).filter((b) => b.includes('Type: AWS::Serverless::Function'));
  assert.ok(functions.length >= 2);
  for (const f of functions) {
    assert.match(f, /Role: !Sub 'arn:aws:iam::\$\{AWS::AccountId\}:role\/LabRole'/);
    assert.doesNotMatch(f, /^\s+Policies:/m);
  }
});
