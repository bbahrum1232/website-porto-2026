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
  // Video portofolio: muat saat terlihat, tunggu frame pertama, baru jalankan autoplay.
  const portfolioVideos = document.querySelectorAll('.card video');
  const loadPortfolioVideo = video=>{
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('muted','');
    video.setAttribute('playsinline','');
    if(video.dataset.loaded) return;
    video.preload = 'metadata';
    video.dataset.loaded = 'true';
    video.load();
  };
  const showVideoFallback = video=>{
    video.controls = true;
    video.closest('.card')?.classList.add('video-needs-interaction');
  };
  const requestVideoPlayback = (video, userInitiated=false)=>{
    if(!video || video.closest('.card')?.classList.contains('hidden')) return;
    if(userInitiated){
      video.dataset.userRequested = 'true';
      video.controls = true;
    }else{
      video.muted = true;
      video.defaultMuted = true;
      video.controls = false;
    }
    loadPortfolioVideo(video);
    // Jangan memanggil play() sebelum browser memiliki data/frame video.
    if(video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA){
      if(video.dataset.waitingForFrame === 'true') return;
      video.dataset.waitingForFrame = 'true';
      const ready = ()=>{
        video.removeEventListener('loadeddata',ready);
        video.removeEventListener('canplay',ready);
        video.dataset.waitingForFrame = 'false';
        if(userInitiated || (video.dataset.inView === 'true' && !video.closest('.card')?.classList.contains('hidden'))){
          requestVideoPlayback(video,userInitiated);
        }
      };
      video.addEventListener('loadeddata',ready,{once:true});
      video.addEventListener('canplay',ready,{once:true});
      return;
    }
    const result = video.play();
    if(result && typeof result.catch === 'function'){
      result.catch(error=>{
        showVideoFallback(video);
        console.warn('Autoplay video tidak diizinkan atau sumber gagal diputar:',video.currentSrc || video.querySelector('source')?.src,error);
      });
    }
  };
  portfolioVideos.forEach(video=>{
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('muted','');
    video.setAttribute('playsinline','');
    video.preload = 'none';
    video.addEventListener('click',()=>requestVideoPlayback(video,true));
    video.addEventListener('loadeddata',()=>{
      if(video.dataset.inView === 'true' && !video.closest('.card')?.classList.contains('hidden')){
        requestVideoPlayback(video);
      }
    });
    video.addEventListener('error',()=>{
      showVideoFallback(video);
      console.error('Video portofolio gagal dimuat:',video.currentSrc || video.querySelector('source')?.src,video.error?.code);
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
    button.addEventListener('click',event=>{
      event.preventDefault();
      event.stopPropagation();
      if(video.paused) requestVideoPlayback(video,true);
      else video.pause();
    });
  });
  const videoObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        const video = entry.target;
        const inView = entry.isIntersecting && !video.closest('.card').classList.contains('hidden');
        video.dataset.inView = String(inView);
        if(inView) requestVideoPlayback(video);
        else video.pause();
      });
    },{rootMargin:'180px 0px',threshold:0.1})
    : null;
  portfolioVideos.forEach(video=>{
    if(videoObserver) videoObserver.observe(video);
    else{
      video.dataset.inView = 'true';
      requestVideoPlayback(video);
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState !== 'visible') return;
    portfolioVideos.forEach(video=>{
      if(video.dataset.inView === 'true' && !video.closest('.card')?.classList.contains('hidden')){
        requestVideoPlayback(video);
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
