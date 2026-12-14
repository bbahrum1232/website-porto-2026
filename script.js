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
  // Video portofolio: muat hanya saat mendekati viewport, lalu coba autoplay
  // dalam keadaan muted agar kompatibel dengan kebijakan autoplay browser.
  const portfolioVideos = document.querySelectorAll('.card video');
  const loadPortfolioVideo = video=>{
    if(video.dataset.loaded) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.dataset.loaded = 'true';
    video.load();
  };
  const playPortfolioVideo = video=>{
    if(video.closest('.card').classList.contains('hidden')) return;
    // Semua video portofolio, termasuk Rosejas, boleh autoplay saat terlihat.
    // Tetap lazy-load agar video di luar layar tidak langsung diunduh.
    loadPortfolioVideo(video);
    video.muted = true;
    const playPromise = video.play();
    if(playPromise && typeof playPromise.catch === 'function'){
      playPromise.catch(()=>{
        video.controls = true;
        video.closest('.card')?.classList.add('video-needs-interaction');
      });
    }
  };
  const startVideoByUser = video=>{
    if(!video) return;
    video.dataset.userRequested = 'true';
    loadPortfolioVideo(video);
    video.controls = true;
    video.muted = true;
    video.play().catch(error=>{
      video.controls = true;
      video.closest('.card')?.classList.add('video-needs-interaction');
      console.error('Video portofolio gagal diputar:',error);
    });
  };
  // Semua video dapat dimulai dengan mengetuk area videonya, termasuk landscape.
  portfolioVideos.forEach(video=>{
    video.addEventListener('click',()=>startVideoByUser(video));
    video.addEventListener('error',()=>{
      video.controls = true;
      video.closest('.card')?.classList.add('video-needs-interaction');
      console.error('Sumber video gagal dimuat:',video.currentSrc || video.querySelector('source')?.src);
    });
  });
  document.querySelectorAll('.card .play').forEach(button=>{
    const video = button.closest('.card').querySelector('video');
    if(!video) return;
    const syncPlaybackState = ()=>{
      const playing = !video.paused && !video.ended;
      button.dataset.playing = String(playing);
      button.setAttribute('aria-label',`${playing ? 'Jeda' : 'Putar'} video`);
    };
    video.addEventListener('play',syncPlaybackState);
    video.addEventListener('playing',syncPlaybackState);
    video.addEventListener('pause',syncPlaybackState);
    video.addEventListener('ended',syncPlaybackState);
    syncPlaybackState();
    button.addEventListener('click',()=>{
      if(video.paused) startVideoByUser(video);
      else video.pause();
    });
  });
  const videoObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        const video = entry.target;
        const shouldPlay = entry.isIntersecting && !video.closest('.card').classList.contains('hidden');
        video.dataset.inView = String(shouldPlay);
        if(shouldPlay){
          playPortfolioVideo(video);
        }else{
          video.pause();
        }
      });
    },{rootMargin:'100px 0px',threshold:0.15})
    : null;
  portfolioVideos.forEach(video=>{
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.preload = 'none';
    if(videoObserver) videoObserver.observe(video);
    else playPortfolioVideo(video);
  });
  // Browser dapat menangguhkan media ketika tab/aplikasi berada di latar belakang.
  // Coba lanjutkan lagi video yang masih terlihat saat halaman aktif kembali.
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState!=='visible') return;
    portfolioVideos.forEach(video=>{
      if(video.dataset.inView==='true' && !video.closest('.card').classList.contains('hidden')){
        playPortfolioVideo(video);
      }
    });
  });
  let selectedCompany = document.querySelector('.chip.active')?.dataset.filter;
  let searchTerm = '';
  const applyCompanyFilter = company=>{
    selectedCompany = company;
    let visibleCards = 0;
    cards.forEach(card=>{
      const searchableText = `${card.textContent} ${card.querySelector('img')?.alt || ''} ${card.dataset.cat || ''}`.toLowerCase();
      const isVisible = card.dataset.company===company && searchableText.includes(searchTerm);
      card.classList.toggle('hidden',!isVisible);
      if(!isVisible) card.querySelector('video')?.pause();
      else if(!videoObserver){
        const video = card.querySelector('video');
        if(video) loadPortfolioVideo(video);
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
