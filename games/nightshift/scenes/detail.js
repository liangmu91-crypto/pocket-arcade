import {watch} from '../watch.js'
import * as cases from './cases.js'
import {diary,finals,lines,memos} from './story.js'
export function createScene(){return watch({...cases,diary,finals,lines,memos})}

