
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const loading = document.getElementById('loading');
const progressBar = document.getElementById('progress-bar');
const progressValue = document.getElementById('progress-value');
const loadingText = document.getElementById('loading-text');
const sceneElement = document.getElementById('scene');

function setProgress(value, message) {
    progressBar.style.width = value + '%';
    progressValue.textContent = value + '%';
    loadingText.textContent = message;
}

async function startGame() {
    try {
        setProgress(15, '3D dvigatel yuklanmoqda...');

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x9eb8cf);
        scene.fog = new THREE.Fog(0x9eb8cf, 120, 350);

        setProgress(35, 'Kamera sozlanmoqda...');

        const camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );

        camera.position.set(35, 30, 45);
        camera.lookAt(0, 0, 0);

        setProgress(50, 'Grafika sozlanmoqda...');

        const renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance'
        });

        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio, 1.5)
        );

        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1;

        sceneElement.appendChild(renderer.domElement);

        setProgress(70, 'Yorug‘lik tizimi yaratilmoqda...');

        const ambient = new THREE.HemisphereLight(
            0xffffff,
            0x657080,
            2
        );

        scene.add(ambient);

        const sun = new THREE.DirectionalLight(
            0xffffff,
            3
        );

        sun.position.set(40, 70, 30);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);

        scene.add(sun);

        setProgress(85, '3D muhit tayyorlanmoqda...');

        const groundGeometry = new THREE.PlaneGeometry(
            100,
            100
        );

        const groundMaterial = new THREE.MeshStandardMaterial({
            color: 0x45494e,
            roughness: 0.9,
            metalness: 0
        });

        const ground = new THREE.Mesh(
            groundGeometry,
            groundMaterial
        );

        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;

        scene.add(ground);

        setProgress(100, 'Tayyor!');

        window.addEventListener('resize', () => {
            camera.aspect =
                window.innerWidth / window.innerHeight;

            camera.updateProjectionMatrix();

            renderer.setSize(
                window.innerWidth,
                window.innerHeight
            );
        });

        function animate() {
            requestAnimationFrame(animate);
            renderer.render(scene, camera);
        }

        animate();

        setTimeout(() => {
            loading.style.display = 'none';
        }, 500);

    } catch (error) {
        console.error(error);
        loadingText.textContent =
            'Xatolik: ' + error.message;
    }
}

startGame();
