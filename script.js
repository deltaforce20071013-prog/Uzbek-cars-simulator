
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';
import JSZip from 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm';

// ELEMENTLAR
const loading = document.getElementById('loading');
const progressBar = document.getElementById('progress-bar');
const progressValue = document.getElementById('progress-value');
const loadingText = document.getElementById('loading-text');

let scene, camera, renderer, controls;
let car = null;
let outsidePosition;
let outsideTarget;
let interiorPosition;
let interiorTarget;
let cameraMode = 'outside';

// SAHNANI TOPISH
let sceneElement = document.getElementById('scene');

if (!sceneElement) {
    sceneElement = document.createElement('div');
    sceneElement.id = 'scene';
    document.body.appendChild(sceneElement);
}

sceneElement.style.cssText = `
    position:fixed;
    inset:0;
    width:100%;
    height:100%;
    overflow:hidden;
`;

// KAMERA TUGMALARI — DARHOL CHIQADI
const cameraPanel = document.createElement('div');

cameraPanel.style.cssText = `
    position:fixed;
    bottom:22px;
    left:50%;
    transform:translateX(-50%);
    z-index:999999;
    display:flex;
    gap:10px;
`;

function createCameraButton(label) {
    const button = document.createElement('button');

    button.textContent = label;

    button.style.cssText = `
        background:#14243a;
        color:white;
        border:2px solid #ffffff;
        border-radius:12px;
        padding:14px 20px;
        font-size:15px;
        font-weight:bold;
        min-width:110px;
        cursor:pointer;
        box-shadow:0 4px 12px #0008;
    `;

    cameraPanel.appendChild(button);
    return button;
}

const outsideButton = createCameraButton('🚘 Tashqi');
const interiorButton = createCameraButton('🎮 Salon');

document.body.appendChild(cameraPanel);

function updateButtons() {
    outsideButton.style.background =
        cameraMode === 'outside' ? '#1675db' : '#14243a';

    interiorButton.style.background =
        cameraMode === 'interior' ? '#1675db' : '#14243a';
}

function switchCamera(mode) {
    if (!camera || !car) {
        if (loadingText) {
            loadingText.textContent = 'Cobalt modeli yuklanishini kuting...';
        }
        return;
    }

    cameraMode = mode;

    if (mode === 'outside') {
        controls.enabled = true;
        camera.position.copy(outsidePosition);
        controls.target.copy(outsideTarget);
        controls.update();
    }

    if (mode === 'interior') {
        controls.enabled = false;
        camera.position.copy(interiorPosition);
        camera.lookAt(interiorTarget);
    }

    updateButtons();
}

outsideButton.onclick = () => switchCamera('outside');
interiorButton.onclick = () => switchCamera('interior');

updateButtons();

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

// ASOSIY O‘YIN
async function startGame() {
    try {
        progress(5, '3D dvigatel ishga tushmoqda...');

        // SAHNA
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x9db5c9);
        scene.fog = new THREE.Fog(0x9db5c9, 100, 250);

        // KAMERA
        camera = new THREE.PerspectiveCamera(
            55,
            window.innerWidth / window.innerHeight,
            0.1,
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

        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;

        sceneElement.appendChild(renderer.domElement);

        // ORBIT CONTROLS
        controls = new OrbitControls(
            camera,
            renderer.domElement
        );

        controls.target.set(0, 1, 0);
        controls.enableDamping = true;
        controls.minDistance = 4;
        controls.maxDistance = 35;
        controls.maxPolarAngle = Math.PI / 2.05;

        // YORITISH
        scene.add(
            new THREE.HemisphereLight(
                0xffffff,
                0x59616b,
                2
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

        // ZIP FAYLNI YUKLASH
        progress(15, 'Cobalt modeli yuklanmoqda...');

        const response = await fetch(
            './assets/cars/cobalt/cobalt_model.zip'
        );

        if (!response.ok) {
            throw new Error('Cobalt ZIP fayli topilmadi.');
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

        const modelBuffer = await modelFile.async(
            'arraybuffer'
        );

        // GLB MODEL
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

        const horizontalSize = Math.max(
            originalSize.x,
            originalSize.z
        );

        if (horizontalSize <= 0) {
            throw new Error('Model o‘lchami noto‘g‘ri.');
        }

        const scale = 4.5 / horizontalSize;

        car.scale.setScalar(scale);
        car.updateMatrixWorld(true);

        const box = new THREE.Box3()
            .setFromObject(car);

        const center = new THREE.Vector3();
        box.getCenter(center);

        car.position.x -= center.x;
        car.position.z -= center.z;
        car.position.y -= box.min.y;

        car.traverse(object => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        scene.add(car);

        // YANGI MODEL O‘LCHAMLARI
        const finalBox = new THREE.Box3()
            .setFromObject(car);

        const size = new THREE.Vector3();
        finalBox.getSize(size);

        const length = Math.max(size.x, size.z);
        const height = size.y;

        const lengthIsX = size.x > size.z;

        // TASHQI KAMERA
        outsidePosition = new THREE.Vector3(
            7, 3.5, 8
        );

        outsideTarget = new THREE.Vector3(
            0, height * 0.55, 0
        );

        // SALON KAMERASI
        // Bu hozircha taxminiy kamera joylashuvi.
        interiorPosition = new THREE.Vector3(
            0,
            height * 0.62,
            0
        );

        interiorTarget = new THREE.Vector3(
            0,
            height * 0.62,
            1
        );

        if (lengthIsX) {
            interiorPosition.x = -length * 0.08;
            interiorTarget.x = length * 0.55;
        } else {
            interiorPosition.z = -length * 0.08;
            interiorTarget.z = length * 0.55;
        }

        // TASHQI KAMERAGA O‘TISH
        switchCamera('outside');

        progress(90, 'Kameralar tayyorlanmoqda...');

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

            if (controls.enabled) {
                controls.update();
            }

            renderer.render(scene, camera);
        }

        animate();

        progress(100, 'Cobalt tayyor!');

        if (loading) {
            setTimeout(() => {
                loading.style.display = 'none';
            }, 700);
        }

        console.log('Cobalt modeli yuklandi.');
        console.log('Model o‘lchami:', size);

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
