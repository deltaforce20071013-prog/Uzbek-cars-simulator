
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';
import JSZip from 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm';

let scene, camera, renderer, controls;
let car = null;

let cameraMode = 'outside';
let outsidePosition, outsideTarget;
let interiorPosition, interiorTarget;

let baseTheta = 0;
let basePhi = Math.PI / 2;
let yawOffset = 0;
let pitchOffset = 0;

let dragging = false;
let previousX = 0;
let previousY = 0;

const loading = document.getElementById('loading');
const progressBar = document.getElementById('progress-bar');
const progressValue = document.getElementById('progress-value');
const loadingText = document.getElementById('loading-text');

let sceneElement = document.getElementById('scene');

if (!sceneElement) {
    sceneElement = document.createElement('div');
    sceneElement.id = 'scene';
    document.body.appendChild(sceneElement);
}

// SAHNA
sceneElement.style.cssText = `
    position:fixed;
    inset:0;
    width:100%;
    height:100%;
    overflow:hidden;
`;

// KAMERA TUGMALARI
const panel = document.createElement('div');

panel.style.cssText = `
    position:fixed;
    bottom:22px;
    left:50%;
    transform:translateX(-50%);
    display:none;
    gap:12px;
    z-index:999999;
`;

function createButton(label) {
    const button = document.createElement('button');

    button.textContent = label;

    button.style.cssText = `
        background:#14243a;
        color:white;
        border:2px solid white;
        border-radius:14px;
        padding:13px 20px;
        min-width:120px;
        font-size:16px;
        font-weight:bold;
        cursor:pointer;
        box-shadow:0 4px 12px #0008;
    `;

    panel.appendChild(button);
    return button;
}

const outsideButton = createButton('🚘 Tashqi');
const interiorButton = createButton('🎮 Salon');

document.body.appendChild(panel);

function updateButtons() {
    outsideButton.style.background =
        cameraMode === 'outside' ? '#1675db' : '#14243a';

    interiorButton.style.background =
        cameraMode === 'interior' ? '#1675db' : '#14243a';
}

// YUKLANISH FOIZI
function progress(value, message) {
    if (progressBar) {
        progressBar.style.width = value + '%';
    }

    if (progressValue) {
        progressValue.textContent = value + '%';
    }

    if (loadingText) {
        loadingText.textContent = message;
    }
}

// SALON KAMERASINING QARASH YO‘NALISHI
function updateInteriorLook() {
    if (!camera || !interiorPosition) return;

    const phi = THREE.MathUtils.clamp(
        basePhi + pitchOffset,
        0.45,
        2.55
    );

    const theta = baseTheta + yawOffset;

    const direction = new THREE.Vector3().setFromSpherical(
        new THREE.Spherical(1, phi, theta)
    );

    const target = interiorPosition.clone().add(direction);

    // Kamera pozitsiyasi o‘zgarmaydi
    camera.position.copy(interiorPosition);
    camera.lookAt(target);
}

// KAMERA ALMASHTIRISH
function switchCamera(mode) {
    if (!camera || !car) return;

    cameraMode = mode;

    if (mode === 'outside') {
        camera.fov = 55;
        camera.updateProjectionMatrix();

        controls.enabled = true;

        camera.position.copy(outsidePosition);
        controls.target.copy(outsideTarget);
        controls.update();
    }

    if (mode === 'interior') {
        camera.fov = 72;
        camera.updateProjectionMatrix();

        controls.enabled = false;

        // Har safar salon rejimiga kirganda markaziy qarash
        yawOffset = 0;
        pitchOffset = 0;

        updateInteriorLook();
    }

    updateButtons();
}

outsideButton.onclick = () => switchCamera('outside');
interiorButton.onclick = () => switchCamera('interior');

// ASOSIY O‘YIN
async function startGame() {
    try {
        progress(5, '3D dvigatel ishga tushmoqda...');

        // SAHNA
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x9db5c9);

        // KAMERA
        camera = new THREE.PerspectiveCamera(
            55,
            window.innerWidth / window.innerHeight,
            0.02,
            500
        );

        camera.position.set(7, 3.5, 8);

        // RENDERER
        renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance'
        });

        renderer.setSize(
            window.innerWidth,
            window.innerHeight
        );

        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio, 1.5)
        );

        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.shadowMap.enabled = true;

        renderer.domElement.style.touchAction = 'none';

        sceneElement.appendChild(renderer.domElement);

        // YORITISH
        scene.add(
            new THREE.HemisphereLight(
                0xffffff,
                0x777777,
                2.5
            )
        );

        const sunlight = new THREE.DirectionalLight(
            0xffffff,
            3
        );

        sunlight.position.set(30, 50, 25);
        sunlight.castShadow = true;
        sunlight.shadow.mapSize.set(2048, 2048);

        scene.add(sunlight);

        // YER
        const ground = new THREE.Mesh(
            new THREE.PlaneGeometry(100, 100),
            new THREE.MeshStandardMaterial({
                color: 0x42474c,
                roughness: 0.95
            })
        );

        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.02;
        ground.receiveShadow = true;

        scene.add(ground);

        // ZIP YUKLASH
        progress(15, 'Cobalt modeli yuklanmoqda...');

        const response = await fetch(
            './assets/cars/cobalt/cobalt_model.zip'
        );

        if (!response.ok) {
            throw new Error('Cobalt ZIP topilmadi.');
        }

        const zipBuffer = await response.arrayBuffer();

        progress(35, 'Model arxivi ochilmoqda...');

        const zip = await JSZip.loadAsync(zipBuffer);

        const modelFile = Object.values(zip.files).find(file =>
            !file.dir &&
            file.name.toLowerCase().endsWith('.glb')
        );

        if (!modelFile) {
            throw new Error('ZIP ichida GLB model topilmadi.');
        }

        const modelBuffer = await modelFile.async('arraybuffer');

        // GLB YUKLASH
        progress(55, 'Cobalt 3D modeli ochilmoqda...');

        const loader = new GLTFLoader();

        const gltf = await new Promise((resolve, reject) => {
            loader.parse(
                modelBuffer,
                '',
                resolve,
                reject
            );
        });

        car = gltf.scene;
        car.updateMatrixWorld(true);

        // MODEL O‘LCHAMI
        const originalBox = new THREE.Box3()
            .setFromObject(car);

        const originalSize = new THREE.Vector3();
        originalBox.getSize(originalSize);

        const originalCenter = new THREE.Vector3();
        originalBox.getCenter(originalCenter);

        const scale = 4.5 / Math.max(
            originalSize.x,
            originalSize.z
        );

        car.scale.setScalar(scale);

        car.position.set(
            -originalCenter.x * scale,
            -originalBox.min.y * scale,
            -originalCenter.z * scale
        );

        car.updateMatrixWorld(true);

        // OYNA MATERIALLARI
        const glassMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xdceeff,
            roughness: 0.08,
            metalness: 0,
            transparent: true,
            opacity: 0.10,
            depthWrite: false,
            side: THREE.DoubleSide
        });

        car.traverse(object => {
            if (!object.isMesh) return;

            object.castShadow = true;
            object.receiveShadow = true;

            const name = object.name.toLowerCase();

            const isWindshield =
                name.includes('windscreen');

            const isDoorGlass =
                name.includes('door') &&
                name.includes('glass');

            if (isWindshield || isDoorGlass) {
                object.material = glassMaterial;
                object.renderOrder = 2;
            }
        });

        scene.add(car);

        // MODEL KOORDINATALARINI WORLD KOORDINATALARIGA O‘TKAZISH
        function modelPoint(x, y, z) {
            return new THREE.Vector3(
                (x - originalCenter.x) * scale,
                (y - originalBox.min.y) * scale,
                (z - originalCenter.z) * scale
            );
        }

        // TASHQI KAMERA
        outsidePosition = new THREE.Vector3(
            7, 3.5, 8
        );

        outsideTarget = new THREE.Vector3(
            0,
            originalSize.y * scale * 0.55,
            0
        );

        // SALON KAMERASI
        // Oldingi balandlikdan pastroq qilindi.
        // X va Z koordinatalari o‘zgarmadi.
        interiorPosition = modelPoint(
            -0.35,
            0.34,
            -0.55
        );

        interiorTarget = modelPoint(
            -0.35,
            0.34,
            -2.50
        );

        // BOSHLANG‘ICH QARASH YO‘NALISHI
        const baseDirection = new THREE.Vector3()
            .subVectors(interiorTarget, interiorPosition)
            .normalize();

        const baseSpherical = new THREE.Spherical()
            .setFromVector3(baseDirection);

        baseTheta = baseSpherical.theta;
        basePhi = baseSpherical.phi;

        // TASHQI KAMERA BOSHQARUVI
        controls = new OrbitControls(
            camera,
            renderer.domElement
        );

        controls.enableDamping = true;
        controls.minDistance = 4;
        controls.maxDistance = 35;
        controls.maxPolarAngle = Math.PI / 2.05;
        controls.target.copy(outsideTarget);
        controls.update();

        // SALONDA BOSHQANI SURIB QARASH
        renderer.domElement.addEventListener(
            'pointerdown',
            event => {
                if (cameraMode !== 'interior') return;

                dragging = true;

                previousX = event.clientX;
                previousY = event.clientY;

                renderer.domElement.setPointerCapture(
                    event.pointerId
                );

                event.preventDefault();
            }
        );

        renderer.domElement.addEventListener(
            'pointermove',
            event => {
                if (!dragging || cameraMode !== 'interior') {
                    return;
                }

                const deltaX = event.clientX - previousX;
                const deltaY = event.clientY - previousY;

                previousX = event.clientX;
                previousY = event.clientY;

                // Chap-o‘ng va yuqori-pastga qarash
                yawOffset -= deltaX * 0.004;
                pitchOffset += deltaY * 0.003;

                // Qarash chegaralari
                yawOffset = THREE.MathUtils.clamp(
                    yawOffset,
                    -1.45,
                    1.45
                );

                pitchOffset = THREE.MathUtils.clamp(
                    pitchOffset,
                    -0.55,
                    0.55
                );

                updateInteriorLook();

                event.preventDefault();
            }
        );

        function stopDragging() {
            dragging = false;
        }

        renderer.domElement.addEventListener(
            'pointerup',
            stopDragging
        );

        renderer.domElement.addEventListener(
            'pointercancel',
            stopDragging
        );

        renderer.domElement.addEventListener(
            'lostpointercapture',
            stopDragging
        );

        // EKRAN O‘ZGARISHI
        window.addEventListener('resize', () => {
            camera.aspect =
                window.innerWidth / window.innerHeight;

            camera.updateProjectionMatrix();

            renderer.setSize(
                window.innerWidth,
                window.innerHeight
            );
        });

        // ANIMATSIYA
        function animate() {
            requestAnimationFrame(animate);

            if (cameraMode === 'outside' && controls.enabled) {
                controls.update();
            }

            renderer.render(scene, camera);
        }

        animate();

        // YUKLANISH TUGADI
        progress(100, 'Cobalt tayyor!');

        setTimeout(() => {
            if (loading) {
                loading.style.display = 'none';
            }

            // Tugmalar faqat yuklanishdan keyin chiqadi
            panel.style.display = 'flex';

        }, 700);

        console.log('Cobalt muvaffaqiyatli yuklandi.');
        console.log('Salon kamerasi tayyor.');

    } catch (error) {
        console.error('SIMULATOR ERROR:', error);

        if (loadingText) {
            loadingText.textContent =
                'XATOLIK: ' + error.message;
        }

        if (progressValue) {
            progressValue.textContent = 'XATO';
        }
    }
}

startGame();
                
