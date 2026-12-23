import EmberExamTestLoader from 'ember-exam/test-support/-private/ember-exam-test-loader';
import { module, test } from 'qunit';

module('Unit | test-loader', function (hooks) {
  hooks.beforeEach(function () {
    this.originalRequire = window.require;
    this.requiredModules = [];
    window.require = (name) => {
      this.requiredModules.push(name);
    };

    window.requirejs.entries = {
      'test-1-test': true,
      'test-2-test': true,
      'test-3-test': true,
      'test-4-test': true,
    };
    this.testem = {
      eventQueue: new Array(),
      emit: function (event) {
        this.eventQueue.push(event);
      },
      on: () => {},
    };
    this.qunit = {
      config: {
        queue: [],
      },
      begin: () => {},
      moduleDone: () => {},
      testDone: () => {},
      modules: [],
      tests: [],
      module(name) {
        this.modules.push(name);
      },
      test(name, callback) {
        this.tests.push({ name, callback });
      },
    };
  });

  hooks.afterEach(function () {
    window.require = this.originalRequire;
  });

  test('loads all test modules by default', async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map(),
      this.qunit,
    );
    await testLoader.loadModules();

    assert.deepEqual(this.requiredModules, [
      'test-1-test',
      'test-2-test',
      'test-3-test',
      'test-4-test',
    ]);
  });

  test('loads all test modules when testem object is not available', async function (assert) {
    const undefinedTestem = undefined;
    const testLoader = new EmberExamTestLoader(
      undefinedTestem,
      new Map(),
      this.qunit,
    );
    await testLoader.loadModules();

    assert.deepEqual(this.requiredModules, [
      'test-1-test',
      'test-2-test',
      'test-3-test',
      'test-4-test',
    ]);
  });

  test('loads modules from a specified partition', async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('partition', 3).set('split', 4),
      this.qunit,
    );
    await testLoader.loadModules();

    assert.deepEqual(this.requiredModules, ['test-3-test']);
  });

  test('loads modules from multiple specified partitions', async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('partition', [1, 3]).set('split', 4),
      this.qunit,
    );
    await testLoader.loadModules();

    assert.deepEqual(this.requiredModules, ['test-1-test', 'test-3-test']);
  });

  test('loads modules from the first partition by default', async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('split', 4),
      this.qunit,
    );
    await testLoader.loadModules();

    assert.deepEqual(this.requiredModules, ['test-1-test']);
  });

  test('handles params as strings', async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('partition', 3).set('split', 4),
      this.qunit,
    );
    await testLoader.loadModules();

    assert.deepEqual(this.requiredModules, ['test-3-test']);
  });

  test('throws an error if splitting less than one', async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('split', 0),
      this.qunit,
    );

    assert.rejects(
      testLoader.loadModules(),
      /You must specify a split greater than 0/,
    );
  });

  test("throws an error if partition isn't a number", async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('split', 2).set('partition', 'foo'),
      this.qunit,
    );

    assert.rejects(
      testLoader.loadModules(),
      /You must specify numbers for partition \(you specified 'foo'\)/,
    );
  });

  test("throws an error if partition isn't a number with multiple partitions", async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('split', 2).set('partition', [1, 'foo']),
      this.qunit,
    );

    assert.rejects(
      testLoader.loadModules(),
      /You must specify numbers for partition \(you specified '1,foo'\)/,
    );
  });

  test('throws an error if loading partition greater than split number', async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('split', 2).set('partition', 3),
      this.qunit,
    );

    assert.rejects(
      testLoader.loadModules(),
      /You must specify partitions numbered less than or equal to your split value/,
    );
  });

  test('throws an error if loading partition greater than split number with multiple partitions', async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('split', 2).set('partition', [2, 3]),
      this.qunit,
    );

    assert.rejects(
      testLoader.loadModules(),
      /You must specify partitions numbered less than or equal to your split value/,
    );
  });

  test('throws an error if loading partition less than one', async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('split', 2).set('partition', 0),
      this.qunit,
    );

    assert.rejects(
      testLoader.loadModules(),
      /You must specify partitions numbered greater than 0/,
    );
  });

  test('load works with a double-digit single partition', async function (assert) {
    window.requirejs.entries = {
      'test-1-test': true,
      'test-2-test': true,
      'test-3-test': true,
      'test-4-test': true,
      'test-5-test': true,
      'test-6-test': true,
      'test-7-test': true,
      'test-8-test': true,
      'test-9-test': true,
      'test-10-test': true,
    };

    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('partition', '10').set('split', 10),
      this.qunit,
    );

    await testLoader.loadModules();

    assert.deepEqual(this.requiredModules, ['test-10-test']);
  });

  test('emit then `set-modules-queue` event when load balance option is true', async function (assert) {
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('loadBalance', true),
      this.qunit,
    );

    await testLoader.loadModules();

    assert.deepEqual(
      this.testem.eventQueue,
      ['testem:set-modules-queue'],
      'testem:set-modules-queue event was fired',
    );
  });

  test('emits only its own partition to the load-balance queue', async function (assert) {
    const emitted = [];
    this.testem.emit = (event, modules) => emitted.push(modules);
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('loadBalance', true).set('split', 2).set('partition', 1),
      this.qunit,
    );

    await testLoader.loadModules();

    assert.deepEqual(emitted, [['test-1-test', 'test-3-test']]);
  });

  test('emits all modules to the load-balance queue when it splits by timings', async function (assert) {
    const emitted = [];
    this.testem.emit = (event, modules) => emitted.push(modules);
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map()
        .set('loadBalance', true)
        .set('split', 2)
        .set('partition', 1)
        .set('splitTimings', true),
      this.qunit,
    );

    await testLoader.loadModules();

    assert.deepEqual(emitted, [
      ['test-1-test', 'test-2-test', 'test-3-test', 'test-4-test'],
    ]);
  });

  test('reports an available module that fails to load and loads the rest', async function (assert) {
    const error = new Error('broken module');
    const loaded = [];
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map(),
      this.qunit,
    );

    await testLoader.loadModules({
      availableModules: {
        'broken-test': () => Promise.reject(error),
        'passing-test': async () => loaded.push('passing-test'),
      },
    });

    assert.deepEqual(this.qunit.modules, ['TestLoader Failures']);
    assert.deepEqual(
      this.qunit.tests.map(({ name }) => name),
      ['broken-test: could not be loaded'],
    );
    assert.throws(this.qunit.tests[0].callback, /broken module/);
    assert.deepEqual(loaded, ['passing-test']);
  });

  test('reports an available module that fails to load when load balancing', async function (assert) {
    const error = new Error('broken module');
    const testLoader = new EmberExamTestLoader(
      this.testem,
      new Map().set('loadBalance', true),
      this.qunit,
    );

    await testLoader.loadModules({
      availableModules: { 'broken-test': () => Promise.reject(error) },
    });
    await testLoader.loadIndividualModule('broken-test');

    assert.deepEqual(this.qunit.modules, ['TestLoader Failures']);
    assert.deepEqual(
      this.qunit.tests.map(({ name }) => name),
      ['broken-test: could not be loaded'],
    );
    assert.throws(this.qunit.tests[0].callback, /broken module/);
  });
});
