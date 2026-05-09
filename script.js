class Vec {
    constructor(x, y) {
        this.x = x
        this.y = y
    }
    copy () { return new Vec(this.x, this.y) }
    mutate(newX, newY) { this.x = newX; this.y = newY; return this }
    toAbs() { return new Vec(Math.abs(this.x), Math.abs(this.y)) }
    toInt(op = 'floor') { return new Vec(Math[op](this.x), Math[op](this.y)) }
    addVec(otherVec) { return new Vec(this.x + otherVec.x, this.y + otherVec.y) }
    subVec(otherVec) { return new Vec(this.x - otherVec.x, this.y - otherVec.y) }
    mulVec(otherVec) { return new Vec(this.x * otherVec.x, this.y * otherVec.y) }
    divVec(otherVec) { return new Vec(this.x / otherVec.x, this.y / otherVec.y) }
    scaleBy(n) { return new Vec(this.x * n, this.y * n) }

    distFromVec(otherVec) {
        const subtracted = this.subVec(otherVec)
        return Math.hypot(subtracted.x, subtracted.y)
    }

    normalizeVec(otherVec) {
        const dist = this.distFromVec(otherVec)
        const foo = otherVec.subVec(this)
        return foo.scaleBy(1 / dist)
    }

    keepInsideRect(rect) {
        const b = rect.getBounds()
        return new Vec(
            Math.max(b.left, Math.min(this.x, b.right)),
            Math.max(b.top, Math.min(this.y, b.bottom)),
        )
    }
}

class Rect {
    constructor(posVec, sizeVec) {
        this.pos = posVec
        this.size = sizeVec
    }

    getBounds() {
        return {
            left: this.pos.x,
            right: this.pos.x + this.size.x,
            top: this.pos.y,
            bottom: this.pos.y + this.size.y,
        }
    }

    contains(vec) {
        const b = this.getBounds()

        if ( b.left <= vec.x && vec.x < b.right && b.top <= vec.y && vec.y < b.bottom) {
            return true
        }
        return false
    }
}

class Force {
    constructor({origin, strength, curve, minRange, maxRange} = {}) {
        this.origin = origin ?? new Vec(0, 0)
        this.strength = strength ?? 1
        this.curve = curve ?? 1
        this.minRange = minRange ?? 0
        this.maxRange = maxRange ?? Infinity
    }
}

class Point {
    constructor({pos, color, forces} = {}) {
        this.pos = pos ?? new Vec(0, 0)
        this.color = color ?? null
        this.forces = forces ?? []
        this.draw()
    }

    draw() {
        ctx.strokeStyle = this.color
        ctx.lineWidth = 3
        ctx.strokeRect(this.pos.x, this.pos.y, 1, 1);
    }

    applyForces() {
        this.forces.forEach((force) => {
            const dist = this.pos.distFromVec(force.origin)
            if (dist > force.maxRange || dist < force.minRange) return

            let forceVec = this.pos.normalizeVec(force.origin).scaleBy(force.strength)
            const inverseSquare = force.curve * ((1 / dist) ** 2)
            forceVec = forceVec.scaleBy(Math.max(inverseSquare, 1))
            this.pos = this.pos.addVec(forceVec).keepInsideRect(SCREEN_RECT)
        })
        
    }

    update() {
        this.applyForces()
        this.draw()
    }
}

let MOUSE_POS = new Vec(0, 0)

const mainCanvas = document.getElementById('main-canvas')

const domRect = mainCanvas.getBoundingClientRect()

const ctx = mainCanvas.getContext('2d')

SCREEN_RECT = new Rect(new Vec(0, 0), new Vec(mainCanvas.width, mainCanvas.height))

function isOnScreen (vec) {
    return SCREEN_RECT.contains(vec)
}

function drawBackground() {
    ctx.fillStyle = '#333'
    ctx.fillRect(0, 0, mainCanvas.width, mainCanvas.height)
}

const testPoints = [
]

document.addEventListener('mousemove', (e) => {
    MOUSE_POS = new Vec(e.clientX, e.clientY)

    const b = mainCanvas.getBoundingClientRect()
    testPoints.forEach((point) => {
        point.forces[0].origin = MOUSE_POS.subVec(b)
    })
})

const dotCount = 33
const dotSpacing = SCREEN_RECT.size.x / dotCount
let attractionStrength = 0.33

for (let x = 0; x < dotCount; x++) {
    for (let y = 0; y < dotCount; y++) {
        let spawnPoint = new Vec((x * dotSpacing) + dotSpacing / 2, (y * dotSpacing) + dotSpacing / 2)
        const tp = new Point({
            pos: spawnPoint.copy(),
            color: 'cyan',
            forces: [
                new Force({
                    origin: new Vec(300, 300),
                    strength: attractionStrength,
                    curve: 0.5,
                    minRange: 1,
                    maxRange: 100,
                }),
                new Force({
                    origin: spawnPoint.copy(),
                    strength: 0.2,
                    curve: 0.1,
                    minRange: 2,
                    maxRange: 8000,
                }),
            ]
        })
        testPoints.push(tp)
    }    
}

const mainCol = document.getElementById('main-col')

const attractionMsg = "Attraction Strength:"
const attractionStrengthLabel = document.createElement('h3')
attractionStrengthLabel.style.marginBlock = '5px'
attractionStrengthLabel.style.fontFamily = 'monospace'
attractionStrengthLabel.style.whiteSpace = 'pre'
mainCol.append(attractionStrengthLabel)

function updateAttractionStrengthMsg() {
    const numText = `${attractionStrength}`.padEnd(5, ' ')
    attractionStrengthLabel.textContent = `${attractionMsg} ${numText}`
}

updateAttractionStrengthMsg()

const slider = document.createElement('input')
slider.style.width = '60%'
slider.setAttribute('type', 'range')
slider.setAttribute('min', '-2')
slider.setAttribute('max', '2')
slider.setAttribute('step', '0.01')
slider.setAttribute('value', '0')
mainCol.append(slider)
slider.addEventListener('input', () => {
    attractionStrength = slider.value
    testPoints.forEach((point) => {
        point.forces[0].strength = parseFloat(attractionStrength)
    })
    updateAttractionStrengthMsg()
})

const intervalId = setInterval(() => {
    drawBackground()

    testPoints.forEach((point) => {
        point.update()
    })
}, 5)