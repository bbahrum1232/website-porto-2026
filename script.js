const currentUrl = new URL(window.location.href);
if(currentUrl.searchParams.get('utm_source')==='chatgpt.com'){
  currentUrl.searchParams.delete('utm_source');
  window.history.replaceState(window.history.state,'',`${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`);
}

  // Filter project berdasarkan company.
  const chips = document.querySelectorAll('.chip');
  const cards = document.querySelectorAll('.card');
  const emptyProject = document.querySelector('.empty-project');
  const projectSearch = document.getElementById('projectSearch');
  // Video portfolio: call play() synchronously on the user's click so
  // mobile browsers retain the user-activation permission.
  const portfolioVideos = [...document.querySelectorAll('.card video')];
  const loadPortfolioVideo = video => {
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('muted','');
    video.setAttribute('playsinline','');
    if (!video.dataset.loaded) {
      video.dataset.loaded = 'true';
      video.preload = 'auto';
      // Let play() initiate loading; calling load() here can reset playback.
    }
  };
  const showVideoFallback = video => {
    video.controls = true;
    video.closest('.card')?.classList.add('video-needs-interaction');
  };
  const playPortfolioVideo = (video, fromUser = false) => {
    if (!video || video.closest('.card')?.classList.contains('hidden')) return;
    if (fromUser) {
      video.dataset.userRequested = 'true';
      video.controls = true;
    } else {
      video.muted = true;
      video.defaultMuted = true;
      video.controls = true;
    }
    loadPortfolioVideo(video);
    // Important: do not await loadeddata/canplay before calling play().
    // Calling play() now preserves the click's user activation on iOS/Android.
    let playPromise;
    try {
      playPromise = video.play();
    } catch (error) {
      showVideoFallback(video);
      console.warn('Video playback failed:', video.currentSrc, error);
      return;
    }
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(error => {
        showVideoFallback(video);
        console.warn('Video could not start:', video.currentSrc || video.querySelector('source')?.src, error);
      });
    }
  };
  portfolioVideos.forEach(video => {
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('muted','');
    video.setAttribute('playsinline','');
    // Muted autoplay is allowed by most mobile and desktop browsers.
    // Videos are loaded only when they approach the viewport.
    video.preload = 'none';
    video.controls = true;
    video.autoplay = true;
    video.setAttribute('autoplay','');
    video.addEventListener('error', () => {
      showVideoFallback(video);
      const card = video.closest('.card');
      let notice = card?.querySelector('.video-error-message');
      if (card && !notice) {
        notice = document.createElement('div');
        notice.className = 'video-error-message';
        notice.textContent = 'Video gagal dimuat. Periksa format MP4 (H.264) atau koneksi.';
        card.appendChild(notice);
      }
      console.error('Portfolio video load error:', video.currentSrc || video.querySelector('source')?.src, video.error?.code);
    });
    video.addEventListener('play', () => {
      // Allow every visible muted portfolio video to autoplay independently.
      const button = video.closest('.card')?.querySelector('.play');
      if (button) button.dataset.playing = 'true';
    });
    video.addEventListener('pause', () => {
      const button = video.closest('.card')?.querySelector('.play');
      if (button) button.dataset.playing = 'false';
    });
  });
  portfolioVideos.forEach(video => {
    video.addEventListener('click', event => {
      // Keep native media controls usable; tapping the video surface itself
      // starts playback only when the video is currently paused.
      if (video.paused && event.target === video) playPortfolioVideo(video, true);
    });
  });
  document.querySelectorAll('.card .play').forEach(button => {
    const video = button.closest('.card')?.querySelector('video');
    if (!video) return;
    button.setAttribute('role','button');
    button.setAttribute('tabindex','0');
    button.setAttribute('aria-label','Putar video');
    const toggle = event => {
      event.preventDefault();
      event.stopPropagation();
      if (video.paused) playPortfolioVideo(video, true);
      else video.pause();
    };
    button.addEventListener('click', toggle);
    button.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') toggle(event);
    });
  });
  const videoObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
          entry.target.dataset.inView = String(entry.isIntersecting);
        });
        // On mobile, play only the most visible video to avoid competing
        // autoplay requests and excessive simultaneous media downloads.
        const visibleVideos = portfolioVideos
          .filter(video => video.dataset.inView === 'true' &&
            !video.closest('.card')?.classList.contains('hidden'))
          .sort((a, b) => {
            const aRect = a.getBoundingClientRect();
            const bRect = b.getBoundingClientRect();
            const area = rect => Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0)) *
              Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
            return area(bRect) - area(aRect);
          });
        const activeVideo = visibleVideos[0];
        // Do not pause a video the visitor has just started manually.
        if (activeVideo && activeVideo.paused) playPortfolioVideo(activeVideo, false);
      }, { rootMargin: '0px', threshold: [0, 0.15, 0.35, 0.6] })
    : null;
  portfolioVideos.forEach(video => {
    if (videoObserver) videoObserver.observe(video);
    else {
      video.dataset.inView = 'true';
      if (!video.closest('.card')?.classList.contains('hidden')) playPortfolioVideo(video, false);
    }
  });
  let selectedCompany = document.querySelector('.chip.active')?.dataset.filter;
  let searchTerm = '';
  const applyCompanyFilter = company=>{
    selectedCompany = company;
    let visibleCards = 0;
    cards.forEach(card=>{
      const searchableText = `${card.textContent} ${card.querySelector('img')?.alt || ''} ${card.dataset.cat || ''}`.toLowerCase();
      const isVisible = (company === "all" || card.dataset.company===company) && searchableText.includes(searchTerm);
      card.classList.toggle('hidden',!isVisible);
      if(!isVisible) card.querySelector('video')?.pause();
      else if(!videoObserver){
        const video = card.querySelector('video');
        if(video) playPortfolioVideo(video, false);
      }
      if(isVisible) visibleCards++; 
    });
    if(emptyProject){
      emptyProject.hidden = visibleCards > 0;
      emptyProject.textContent = searchTerm ? 'Tidak ada karya yang cocok dengan pencarian ini.' : 'Project untuk company ini belum ditambahkan.';
    }
  };
  projectSearch?.addEventListener('input',()=>{
    searchTerm = projectSearch.value.trim().toLowerCase();
    applyCompanyFilter(selectedCompany);
  });
  chips.forEach(chip=>{
    chip.addEventListener('click',()=>{
      chips.forEach(c=>c.classList.remove('active'));
      chip.classList.add('active');
      applyCompanyFilter(chip.dataset.filter);
    });
  });
  document.querySelectorAll('.portfolio-category').forEach(category=>{
    category.addEventListener('click',()=>{
      const matchingChip = document.querySelector(`.chip[data-filter="${category.dataset.filter}"]`);
      matchingChip?.click();
      document.querySelector('#portfolio-gallery .chips')?.scrollIntoView({behavior:'smooth',block:'center'});
    });
  });
  applyCompanyFilter(selectedCompany);

  // mobile nav
  const burger = document.getElementById('burger');
  const navLinks = document.querySelector('.nav-links');
  burger?.addEventListener('click',()=>{
    const open = navLinks.classList.toggle('open');
    burger.setAttribute('aria-expanded',String(open));
  });
  navLinks?.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{
    navLinks.classList.remove('open');
    burger?.setAttribute('aria-expanded','false');
  }));

  // Fill each marquee so the moving logo loop never leaves an empty area.
  document.querySelectorAll('.adobe-marquee-track').forEach(track=>{
    const logoSet = track.querySelector('.adobe-marquee-set');
    if(!logoSet) return;
    const unit = logoSet.outerHTML;
    track.innerHTML = unit;
    while(track.scrollWidth < window.innerWidth * 1.2){
      track.insertAdjacentHTML('beforeend',unit);
    }
    track.insertAdjacentHTML('beforeend',track.innerHTML);
  });
