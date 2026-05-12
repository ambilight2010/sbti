import sbti from './sbti.js'
import pbti from './pbti.js'

const apps = { sbti, pbti }

function appIdFromPath() {
  const firstSegment = window.location.pathname.split('/').filter(Boolean)[0]
  return apps[firstSegment] ? firstSegment : 'sbti'
}

export default apps[appIdFromPath()]
