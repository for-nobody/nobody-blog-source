levels();gaps();showPlay();showWorld(focus.world);showTheme();
i18n.init();
if(memories.length)archive();
fit();prologue();initialise();
setInterval(tick,220);requestAnimationFrame(frame);
