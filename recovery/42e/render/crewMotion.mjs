const directions = ['south', 'west', 'east', 'north'];
export function directionRow(direction) {
    return directions.indexOf(direction);
}
export class CrewMotion {
    previous;
    facing = 'south';
    distance = 0;
    framesPerTile;
    constructor(framesPerTile) {
        this.framesPerTile = framesPerTile;
    }
    update(feet, seconds, idleFacing) {
        const dx = this.previous ? feet.x - this.previous.x : 0;
        const dy = this.previous ? feet.y - this.previous.y : 0;
        this.previous = { ...feet };
        const distance = Math.abs(dx) + Math.abs(dy);
        const moving = distance > 1e-6;
        if (moving) {
            this.facing = Math.abs(dx) >= Math.abs(dy)
                ? dx > 0 ? 'east' : 'west'
                : dy > 0 ? 'south' : 'north';
            this.distance += distance;
        }
        else {
            this.facing = idleFacing ?? this.facing;
            this.distance = 0;
        }
        return {
            direction: this.facing,
            moving,
            frame: moving
                ? Math.floor(this.distance * this.framesPerTile) % 4
                : Number(seconds % 4.5 >= 4.35),
        };
    }
}
