// WebKit can defer even a default text track until its first explicit
// selection. Set the initial mode once. A viewer's later choice sticks.
for(const video of document.querySelectorAll('video')){
  function enable(){
    const captions=video.querySelector('track[default]')?.track
    if(captions&&captions.mode==='disabled')captions.mode='showing'
  }
  if(video.readyState>=1)enable()
  else video.addEventListener('loadedmetadata',enable,{once:true})
}
