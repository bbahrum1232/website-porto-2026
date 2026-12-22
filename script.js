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
  // Portfolio videos: keep network and decoding work limited to the
  // single most visible video. Off-screen and filtered videos are paused.
  const portfolioVideos = [...document.querySelectorAll('.card video')];
  const showVideoFallback = video => {
    video.controls = true;
    video.closest('.card')?.classList.add('video-needs-interaction');
  };
  const loadPortfolioVideo = video => {
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    if (!video.dataset.loaded) {
      video.dataset.loaded = 'true';
      video.preload = 'auto';
      // Source loading starts only when the video is selected for playback.
      video.load();
    }
  };
  const pausePortfolioVideo = video => {
    if (!video.paused) video.pause();
  };
  const playPortfolioVideo = (video, fromUser = false) => {
    if (!video || video.closest('.card')?.classList.contains('hidden')) return;
    portfolioVideos.forEach(other => {
      if (other !== video) pausePortfolioVideo(other);
    });
    video.muted = !fromUser || video.muted;
    video.defaultMuted = video.muted;
    video.controls = true;
    loadPortfolioVideo(video);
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
    video.preload = 'none';
    video.autoplay = false;
    video.removeAttribute('autoplay');
    video.controls = true;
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
      // Native controls must obey the same single-active-video rule.
      portfolioVideos.forEach(other => {
        if (other !== video) pausePortfolioVideo(other);
      });
      const button = video.closest('.card')?.querySelector('.play');
      if (button) button.dataset.playing = 'true';
    });
    video.addEventListener('pause', () => {
      const button = video.closest('.card')?.querySelector('.play');
      if (button) button.dataset.playing = 'false';
    });
    video.addEventListener('click', event => {
      if (video.paused && event.target === video) playPortfolioVideo(video, true);
    });
  });

  document.querySelectorAll('.card .play').forEach(button => {
    const video = button.closest('.card')?.querySelector('video');
    if (!video) return;
    button.setAttribute('role', 'button');
    button.setAttribute('tabindex', '0');
    button.setAttribute('aria-label', 'Putar video');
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

  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const videoObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        entries.forEach(entry => {
          entry.target.dataset.inView = String(entry.isIntersecting);
          if (!entry.isIntersecting) pausePortfolioVideo(entry.target);
        });
        if (prefersReducedMotion) return;
        const visibleVideos = portfolioVideos
          .filter(video => video.dataset.inView === 'true' &&
            !video.closest('.card')?.classList.contains('hidden'))
          .sort((a, b) => {
            const visibleArea = video => {
              const rect = video.getBoundingClientRect();
              const width = Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
              const height = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
              return width * height;
            };
            return visibleArea(b) - visibleArea(a);
          });
        const activeVideo = visibleVideos[0];
        portfolioVideos.forEach(video => {
          if (video !== activeVideo) pausePortfolioVideo(video);
        });
        if (activeVideo && activeVideo.paused) playPortfolioVideo(activeVideo, false);
      }, { rootMargin: '0px', threshold: [0, 0.15, 0.35, 0.6] })
    : null;

  portfolioVideos.forEach(video => {
    if (videoObserver) videoObserver.observe(video);
    else video.dataset.inView = 'false';
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) portfolioVideos.forEach(pausePortfolioVideo);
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
