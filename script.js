
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';
import JSZip from 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm';

const loading = document.getElementById('loading');
const progressBar = document.getElementById('progress-bar');
const progressValue = document.getElementById('progress-value');
const loadingText = document.getElementById('loading-text');
const sceneElement = document.getElementById('scene');

function progress(value, message) {
    progressBar.style.width = value + '%';
    progressValue.textContent = value + '%';
    loadingText.textContent = message;
}

async function startGame() {
    try {
        progress(5, '3D dvigatel ishga tushmoqda...');

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x9db5c9);
        scene.fog = new THREE.Fog(0x9db5c9, 100, 250);

        const camera = new THREE.PerspectiveCamera(
            55, window.innerWidth / window.innerHeight, 0.1, 500
        );

        camera.position.set(7, 3.5, 8);

        const renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance'
        });

        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;

        sceneElement.appendChild(renderer.domElement);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(0, 1, 0);
        controls.enableDamping = true;
        controls.minDistance = 4;
        controls.maxDistance = 35;
        controls.maxPolarAngle = Math.PI / 2.05;

        const hemisphere = new THREE.HemisphereLight(
            0xffffff, 0x59616b, 2
        );
        scene.add(hemisphere);

        const sunlight = new THREE.DirectionalLight(0xffffff, 3);
        sunlight.position.set(30, 50, 25);
        sunlight.castShadow = true;
        sunlight.shadow.mapSize.set(2048, 2048);
        sunlight.shadow.camera.left = -20;
        sunlight.shadow.camera.right = 20;
        sunlight.shadow.camera.top = 20;
        sunlight.shadow.camera.bottom = -20;
        scene.add(sunlight);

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

        progress(15, 'Cobalt modeli qidirilmoqda...');

        const response = await fetch(
            './assets/cars/cobalt/cobalt_model.zip'
        );

        if (!response.ok) {
            throw new Error('Cobalt ZIP fayli topilmadi.');
        }

        const zipBuffer = await response.arrayBuffer();

        progress(35, 'Cobalt arxivi ochilmoqda...');

        const zip = await JSZip.loadAsync(zipBuffer);

        const modelFile = Object.values(zip.files).find(file =>
            !file.dir && file.name.toLowerCase().endsWith('.glb')
        );

        if (!modelFile) {
            throw new Error('ZIP ichida GLB model topilmadi.');
        }

        const modelBuffer = await modelFile.async('arraybuffer');

        progress(55, 'Cobalt 3D modeli yuklanmoqda...');

        const loader = new GLTFLoader();

        const gltf = await new Promise((resolve, reject) => {
            loader.parse(modelBuffer, '', resolve, reject);
        });

        const car = gltf.scene;
        car.updateMatrixWorld(true);

        const originalBox = new THREE.Box3().setFromObject(car);
        const originalSize = new THREE.Vector3();
        originalBox.getSize(originalSize);

        const horizontalSize = Math.max(
            originalSize.x,
            originalSize.z
        );

        if (horizontalSize <= 0) {
            throw new Error('Model o‘lchamini aniqlab bo‘lmadi.');
        }

        const scale = 4.5 / horizontalSize;
        car.scale.setScalar(scale);
        car.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(car);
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

        progress(85, 'Kameralar sozlanmoqda...');

        // TASHQI KAMERA
        const outsidePosition = new THREE.Vector3(7, 3.5, 8);
        const outsideTarget = new THREE.Vector3(0, 1, 0);

        camera.position.copy(outsidePosition);
        controls.target.copy(outsideTarget);
        controls.update();

        // SALON KAMERASI UCHUN TAXMINIY JOYLASHUV
        const carBox = new THREE.Box3().setFromObject(car);
        const carSize = new THREE.Vector3();
        carBox.getSize(carSize);

        const carHeight = carSize.y;
        const carLength = Math.max(carSize.x, carSize.z);
        const cabinHeight = Math.max(0.7, carHeight * 0.58);

        const isLengthX = carSize.x > carSize.z;

        const interiorPosition = new THREE.Vector3(
            0,
            cabinHeight,
            0
        );

        const interiorTarget = new THREE.Vector3(
            0,
            cabinHeight,
            0
        );

        if (isLengthX) {
            interiorPosition.x = -carLength * 0.08;
            interiorTarget.x = interiorPosition.x + carLength * 0.65;
        } else {
            interiorPosition.z = -carLength * 0.08;
            interiorTarget.z = interiorPosition.z + carLength * 0.65;
        }

        // KAMERA ALMASHTIRISH TUGMALARI
        const cameraPanel = document.createElement('div');

        cameraPanel.style.cssText = `
            position:fixed;
            bottom:22px;
            left:50%;
            transform:translateX(-50%);
            display:flex;
            gap:10px;
            z-index:1000;
        `;

        function makeButton(label) {
            const button = document.createElement('button');
            button.textContent = label;
            button.style.cssText = `
                padding:13px 20px;
                border:1px solid #ffffff55;
                border-radius:12px;
                background:#111c2c;
                color:white;
                font-size:15px;
                font-weight:bold;
                cursor:pointer;
            `;
            return button;
        }

        const outsideButton = makeButton('🚘 Tashqi');
        const interiorButton = makeButton('🎮 Salon');

        cameraPanel.appendChild(outsideButton);
        cameraPanel.appendChild(interiorButton);
        document.body.appendChild(cameraPanel);

        outsideButton.onclick = () => {
            controls.enabled = true;
            camera.position.copy(outsidePosition);
            controls.target.copy(outsideTarget);
            controls.update();
        };

        interiorButton.onclick = () => {
            controls.enabled = false;
            camera.position.copy(interiorPosition);
            camera.lookAt(interiorTarget);
        };

        progress(100, 'Cobalt tayyor!');

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();

            renderer.setSize(
                window.innerWidth,
                window.innerHeight
            );
        });

        function animate() {
            requestAnimationFrame(animate);
            if (controls.enabled) controls.update();
            renderer.render(scene, camera);
        }

        animate();

        setTimeout(() => {
            loading.style.display = 'none';
        }, 700);

        console.log('Cobalt muvaffaqiyatli yuklandi!');
        console.log('Model o‘lchami:', originalSize);

    } catch (error) {
        console.error(error);
        loadingText.textContent = 'Xatolik: ' + error.message;
        progressValue.textContent = 'XATO';
    }
}

startGame();
            
