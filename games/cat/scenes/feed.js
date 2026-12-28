export const feed={tap(game,to,from){
 if(Math.hypot(to.x-from.x,to.y-from.y)>14)return
 game.tap(to.x,to.y,to.id)
}}