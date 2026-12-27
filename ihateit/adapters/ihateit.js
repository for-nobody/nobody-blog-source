'use strict';
const render = require('../render.cjs');

module.exports = function registerCity(hexo) {
  hexo.extend.generator.register('ihateit-city', function () {
    return { path: 'ihateit/index.html', data: render() };
  });
};
