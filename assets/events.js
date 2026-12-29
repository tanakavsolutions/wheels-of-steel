(() => {
  'use strict';
  const shows = [
    ['birthday-in-harare', 'Harare · MC', 'Birthday welcome', 'D-Train welcomes guests in front of a black and gold balloon arch.'],
    ['dj-and-mc', 'DJ & MC', 'In the booth', 'D-Train in a blue dinner jacket beside the DJ in green headphones.'],
    ['behind-the-decks', 'DJ set', 'Behind the decks', 'The Wheels of Steel mixer and laptop seen from the DJ booth.'],
    ['wedding-reception', 'Event MC', 'Wedding reception', 'D-Train crosses the reception hall with a microphone.'],
    ['full-house', 'Celebration', 'A full house', 'Guests gathered around tables across the hall.'],
    ['live-stage', 'Live show', 'On stage', 'Two performers on a stage lit in violet and red.'],
    ['sound-check', 'Event sound', 'The PA setup', 'A close look at the HK Audio column speaker and subwoofer beside the sound desk.'],
    ['dance-floor', 'Party', 'On the dance floor', 'Guests form a circle and cheer on dancers in the middle of the floor.'],
    ['celebration', 'Reception', 'Joining the party', 'The camera pans from the reception tables to guests dancing together.']
  ];
  const carousel = document.getElementById('shows');
  if (!carousel) return;
  const $ = s => carousel.querySelector(s);
  const track = $('#track'), dialog = $('dialog'), film = $('dialog video'), rotation = $('#auto');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const num = n => String(n + 1).padStart(2, '0');
  $('#total').textContent = String(shows.length).padStart(2, '0');
  const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
  let current = 0, running = !reduce.matches && !navigator.connection?.saveData, visible = false;
  let touchScroll = false, scrollTimer;
  const items = shows.map(([id, role, title, summary], i) => {
    const card = document.createElement('article');
    card.setAttribute('aria-label', (i+1) + ' of ' + shows.length + '. ' + summary);
    card.setAttribute('aria-roledescription','slide');
    card.innerHTML = '<button class="clip"><span class="frame"><video preload="none" muted playsinline aria-hidden="true"></video><span class="disc"></span><span class="progress"></span></span><span class="label"></span><span class="title"></span></button><button class="expand">' + icon('expand') + '</button>';
    const video = card.querySelector('video'), clip = card.querySelector('.clip'), expand = card.querySelector('.expand');
    const progress = card.querySelector('.progress'), disc = card.querySelector('.disc');
    const src = 'assets/events/' + id + '.mp4';
    video.poster = 'assets/events/' + id + '.webp';
    video.muted = true;
    card.querySelector('.label').textContent = role;
    card.querySelector('.title').textContent = title;
    track.append(card);
    const marker = document.createElement('button');
    marker.setAttribute('aria-label','Show ' + title);
    $('.markers').append(marker);
    expand.setAttribute('aria-label','Enlarge ' + title);
    clip.onclick = () => {
      running = current !== i || !running;
      choose(i);
    };
    marker.onclick = () => choose(i);
    expand.onclick = () => {
      $('#film-name').textContent = title;
      film.poster = video.poster;
      film.src = src;
      film.setAttribute('aria-label',summary);
      dialog.showModal();
      update();
      film.currentTime = video.ended ? 0 : video.currentTime;
      film.play().catch(()=>{});
    };
    video.ontimeupdate = () => {
      progress.style.transform = 'scaleX(' + (video.duration && current === i ? video.currentTime / video.duration : 0) + ')';
    };
    video.onended = () => { if (current === i && running && visible && !document.hidden && !document.querySelector('dialog[open]')) choose(i+1,false); };
    return {card, video, clip, marker, progress, disc, title, src};
  });
  function update(){
    $('#current').textContent = num(current);
    rotation.querySelector('span').textContent = running ? 'Pause slideshow' : 'Play slideshow';
    rotation.querySelector('use').setAttribute('href', running ? '#pause' : '#play');
    items.forEach(({card, clip, video, marker, disc, title, src}, i) => {
      const active = current === i;
      const playing = active && running && visible && !document.hidden && !document.querySelector('dialog[open]');
      card.classList.toggle('current', active);
      marker.setAttribute('aria-current',String(active));
      disc.innerHTML = icon(playing ? 'pause' : 'play');
      clip.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + title);
      if(!playing){ video.pause(); return; }
      if(!video.hasAttribute('src')) video.src = src;
      if(video.ended) video.currentTime = 0;
      video.play().catch(err=>{
        if(err.name === 'AbortError' || current !== i || !running) return;
        running = false;
        update();
        $('[role=status]').textContent = 'Playback paused. Select a video to play it.';
      });
    });
  }
  function reveal(){
    const card = items[current].card;
    const off = card.offsetLeft - track.scrollLeft;
    if(off < -1 || off + card.offsetWidth > track.clientWidth + 1) {
      track.scrollTo({left:card.offsetLeft, behavior: reduce.matches ? 'auto' : 'smooth'});
    }
  }
  function choose(index,announce=true,scroll=true){
    const next = (index + items.length) % items.length;
    if(current !== next){
      const old = items[current];
      old.video.pause();
      if(old.video.hasAttribute('src')){
        old.video.removeAttribute('src');
        old.video.load();
      }
      old.progress.style.transform = 'scaleX(0)';
      current = next;
    }
    if(scroll) { touchScroll=false; reveal(); }
    if(announce) $('[role=status]').textContent = items[current].title + ', ' + (current+1) + ' of ' + items.length;
    update();
  }
  $('#next').onclick = () => choose(current+1);
  $('#prev').onclick = () => choose(current-1);
  rotation.onclick = () => { running = !running; choose(current); };
  carousel.onkeydown = e => {
    if(dialog.open || e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    choose(current+(e.key === 'ArrowLeft' ? -1 : 1));
    if(track.contains(document.activeElement)) items[current].clip.focus({preventScroll:true});
  };
  track.addEventListener('pointerdown',()=>{touchScroll=true;},{passive:true});
  track.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>0)touchScroll=true;},{passive:true});
  track.addEventListener('scroll',()=>{
    clearTimeout(scrollTimer);
    scrollTimer=setTimeout(()=>{
      if(!touchScroll) return;
      touchScroll=false;
      const widths = items.map(({card})=>{
        const left=card.offsetLeft-track.scrollLeft;
        return Math.round(Math.min(track.clientWidth,left+card.offsetWidth)-Math.max(0,left));
      });
      const best = widths.findIndex(w=>w>=Math.max(...widths)-1);
      choose(best,true,false);
    },145);
  },{passive:true});
  $('dialog button').onclick = () => dialog.close();
  dialog.onclick = e => {if(e.target===dialog) dialog.close();};
  dialog.onclose = () => { film.pause(); film.removeAttribute('src'); film.load(); update(); };
  // The brand introduction and the site's other video player can also cover this section.
  const modalObserver = new MutationObserver(update);
  document.querySelectorAll('dialog:not(.highlight-dialog)').forEach(modal => {
    modalObserver.observe(modal, {attributes:true, attributeFilter:['open']});
  });
  document.addEventListener('visibilitychange',update);
  window.addEventListener('resize',reveal);
  reduce.addEventListener('change',()=>{if(reduce.matches){running=false;update();}});
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting && entry.intersectionRatio>=.24;
    update();
  },{threshold:[0,.24],rootMargin:'-80px 0px 0px'}).observe(track);
  update();
})();
