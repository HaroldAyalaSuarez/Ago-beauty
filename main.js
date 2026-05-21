import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Registrar GSAP ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

// === INICIALIZACIÓN ===
const canvas = document.getElementById('webgl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071a2b);
scene.fog = new THREE.FogExp2(0x071a2b, 0.008);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
camera.position.set(1.8, 1.2, 2.5);
camera.lookAt(0, 0.2, 0);

// Luces
const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
scene.add(ambientLight);
const mainLight = new THREE.DirectionalLight(0xfff5e0, 1.5);
mainLight.position.set(3, 5, 2);
mainLight.castShadow = true;
scene.add(mainLight);
const backLight = new THREE.PointLight(0xffaa66, 0.7);
backLight.position.set(-1, 1.5, -2);
scene.add(backLight);
const fillLight = new THREE.PointLight(0x88aaff, 0.6);
fillLight.position.set(1, 1.2, 1.5);
scene.add(fillLight);

// Variables
let modelRef = null;
let mixer = null;
const clock = new THREE.Clock();
let originalMaterials = new Map();
let isHovering = false;

// Raycaster
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Redimensionar canvas
function resizeCanvas() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
}

// Coordenadas del mouse
function updateMouseCoordinates(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

// Hover
window.addEventListener('mousemove', (event) => {
    if (!modelRef) return;
    updateMouseCoordinates(event);
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(modelRef, true);
    
    if (intersects.length > 0) {
        if (!isHovering) {
            isHovering = true;
            modelRef.scale.set(2.7, 2.7, 2.7);
            modelRef.traverse(child => {
                if (child.isMesh && child.material) {
                    if (!originalMaterials.has(child.uuid)) {
                        originalMaterials.set(child.uuid, {
                            color: child.material.color ? child.material.color.clone() : null,
                            emissive: child.material.emissive ? child.material.emissive.clone() : null
                        });
                    }
                    if (child.material.color) child.material.color.setHex(0xffaa88);
                    if (child.material.emissive) child.material.emissive.setHex(0x442200);
                }
            });
        }
    } else {
        if (isHovering) {
            isHovering = false;
            modelRef.scale.set(2.5, 2.5, 2.5);
            modelRef.traverse(child => {
                if (child.isMesh && child.material) {
                    const orig = originalMaterials.get(child.uuid);
                    if (orig && orig.color && child.material.color) child.material.color.copy(orig.color);
                    if (orig && orig.emissive && child.material.emissive) child.material.emissive.copy(orig.emissive);
                }
            });
        }
    }
});

// Click
window.addEventListener('click', (event) => {
    if (!modelRef) return;
    updateMouseCoordinates(event);
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(modelRef, true);
    
    if (intersects.length > 0) {
        const originalScale = modelRef.scale.clone();
        modelRef.scale.set(originalScale.x * 1.2, originalScale.y * 1.2, originalScale.z * 1.2);
        const tempColors = [];
        modelRef.traverse(child => {
            if (child.isMesh && child.material && child.material.color) {
                tempColors.push(child.material.color.clone());
                child.material.color.setHex(0xffcc77);
            }
        });
        setTimeout(() => {
            if (modelRef) {
                modelRef.scale.copy(originalScale);
                modelRef.traverse(child => {
                    if (child.isMesh && child.material && child.material.color && tempColors.length) {
                        child.material.color.copy(tempColors.shift());
                    }
                });
            }
        }, 300);
    }
});

// Cargar modelo
const loader = new GLTFLoader();
loader.load('./models/jabon.glb',
    (gltf) => {
        const model = gltf.scene;
        modelRef = model;
        model.position.set(0, 0.2, 0);
        model.scale.set(2.5, 2.5, 2.5);
        model.rotation.set(0.5, -0.3, 1);
        model.traverse(child => {
            if (child.isMesh) {
                child.castShadow = true;
                if (child.material) {
                    originalMaterials.set(child.uuid, {
                        color: child.material.color ? child.material.color.clone() : null,
                        emissive: child.material.emissive ? child.material.emissive.clone() : null
                    });
                }
            }
        });
        scene.add(model);
        
        if (gltf.animations.length) {
            mixer = new THREE.AnimationMixer(model);
            gltf.animations.forEach(clip => mixer.clipAction(clip).play());
        }

        // ========== ANIMACIONES GSAP ==========
        // Rotación del modelo en la sección "experience"
        gsap.to(modelRef.rotation, {
            y: Math.PI * 2,
            scrollTrigger: {
                trigger: '.experience',
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
                immediateRender: false
            }
        });

        // Movimiento de cámara
        gsap.to(camera.position, {
            z: 1.2,
            y: 0.3,
            x: -0.5,
            scrollTrigger: {
                trigger: '.about',
                start: 'top center',
                end: '.contact-section bottom center',
                scrub: true,
                onUpdate: () => camera.lookAt(0, 0.2, 0)
            }
        });

        // Movimiento de la luz principal
        gsap.to(mainLight.position, {
            x: -2,
            y: 3,
            z: 1,
            scrollTrigger: {
                trigger: '.benefits-section',
                start: 'top center',
                end: '.experience bottom center',
                scrub: true
            }
        });
    },
    (xhr) => console.log(`Cargando: ${Math.floor(xhr.loaded / xhr.total * 100)}%`),
    (error) => console.error("Error cargando modelo:", error)
);

// ========== ANIMACIONES DE TEXTO Y SECCIONES ==========
// Hero text al cargar
gsap.from('.hero .hero-text', {
    opacity: 0,
    y: 80,
    duration: 1.2,
    ease: 'power3.out'
});

// Aparición de cada sección con scroll
gsap.utils.toArray('.section:not(.hero)').forEach(section => {
    const content = section.querySelector('.content, .products-grid, .benefits-grid, .testimonials-grid, form');
    if (content) {
        gsap.from(content, {
            opacity: 0,
            y: 60,
            duration: 0.8,
            scrollTrigger: {
                trigger: section,
                start: 'top 80%',
                end: 'bottom 30%',
                toggleActions: 'play none none reverse'
            }
        });
    }
});

// Botones
gsap.from('button', {
    opacity: 0,
    scale: 0.9,
    duration: 0.6,
    delay: 0.5,
    stagger: 0.2
});

// Animación loop
function animate() {
    const delta = clock.getDelta();
    if (mixer) mixer.update(delta);
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}
animate();

// Resize
window.addEventListener('resize', () => {
    resizeCanvas();
});
resizeCanvas();