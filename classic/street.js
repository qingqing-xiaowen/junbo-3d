(() => {
  'use strict';
  const archiveWorks = {
    'case-douyin': 'douyin-game-account',
    'douyin-evidence': 'douyin-game-account',
    'case-xiaohongshu': 'xiaohongshu-matrix',
    'case-tieba': 'tieba-hot-topics',
    'case-comfyui': 'comfyui-commerce-workflow',
    'case-reverser': 'runninghub-workflow-reverser',
    'case-prompts': 'aigc-prompt-library',
    'case-rose': 'liquid-silk-rose',
    'case-libai': 'libai-life',
    'video-moli': 'moli-first-page',
    'video-python': 'python-course-comparison',
    'video-evolution': 'evolution-contract',
    'source-web-fetch': 'web-fetch-benchmark',
    'source-bilibili-comments': 'bilibili-comment-case',
    'source-agent-native-browser': 'agent-native-browser',
    'article1': 'codex-deepseek-bridge',
    'article2': 'multi-agent-failures',
    'article3': 'agent-labor-market',
    'lit-essay': 'literary-farewell',
    'lit-poetry': 'literary-growth-poem',
    'lit-lixia': 'literary-lixia',
    'lexmount-challenge-experience': 'developer-challenge'
  };
  const entrance = document.getElementById('street-entry');
  function syncEntrance() {
    const hash = location.hash.slice(1);
    const workId = Object.hasOwn(archiveWorks, hash) ? archiveWorks[hash] : '';
    entrance.href = workId ? '../index.html?work=' + encodeURIComponent(workId) : '../index.html';
    entrance.title = workId ? '进入当前作品对应的展位' : '进入王君博 3D 作品集';
  }
  window.addEventListener('hashchange', syncEntrance);
  window.addEventListener('pageshow', syncEntrance);
  syncEntrance();
})();
