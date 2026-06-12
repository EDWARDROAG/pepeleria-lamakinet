import argparse
import os
import hashlib
import json
import tkinter as tk
from tkinter import filedialog

# ==========================
# CONFIGURACIÓN
# ==========================

EXCLUDE_DIRS = {
    "node_modules", ".git", "dist", "build",
    "__pycache__", ".next", "coverage",
    # 🆕 NUEVAS EXCLUSIONES
    "templates",           # ← Excluye carpetas de plantillas
    "base-papeleria",      # ← Excluye plantillas específicas
    "base-electronica",
    "base-educacion",
    "base-fabrica-alimentos",
    "base-servicios-profesionales",
    "base-tienda-tecnologia"
}

EXCLUDE_FILES = {
    ".env", ".env.local", "package-lock.json", "yarn.lock"
}

# 🆕 También excluir rutas que contengan estas palabras
EXCLUDE_PATH_PATTERNS = [
    "/templates/",
    "/base-",
    "\\templates\\",
    "\\base-"
]

VALID_EXTENSIONS = {".js", ".jsx", ".ts", ".tsx", ".json"}
MAX_FILE_SIZE = 300000  # 300KB
SPEC_REF = "CABECERA_ESPECIFICACION.md (en raiz del proyecto) - formato y convenciones"


# ==========================
# UTILIDADES
# ==========================

def get_hash(filepath):
    hasher = hashlib.md5()
    with open(filepath, "rb") as f:
        hasher.update(f.read())
    return hasher.hexdigest()


def should_include(filepath):
    """Verifica si un archivo debe ser incluido"""
    # 🆕 Verificar patrones de exclusión en la ruta
    for pattern in EXCLUDE_PATH_PATTERNS:
        if pattern in filepath.replace(os.sep, '/'):
            return False
    
    ext = os.path.splitext(filepath)[1]
    if ext not in VALID_EXTENSIONS:
        return False
    if os.path.getsize(filepath) > MAX_FILE_SIZE:
        return False
    return True


# ==========================
# FUNCIÓN CORREGIDA: Extract Headers
# ==========================

def extract_headers(filepath):
    """
    Extrae SOLO la cabecera documental del inicio del archivo.
    Asume que el archivo EMPIEZA con /** (puede tener espacios antes)
    """
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            content = f.read()
    except Exception as e:
        return f"(Error al leer: {str(e)})"
    
    # Eliminar espacios en blanco al inicio
    content = content.lstrip()
    
    # Verificar que empieza con /**
    if not content.startswith('/**'):
        return "(Sin cabecera JSDoc al inicio - ver " + SPEC_REF + ")"
    
    # Encontrar el cierre del comentario
    end_idx = content.find('*/', 2)  # Buscar desde después de /**
    if end_idx == -1:
        return "(Cabecera JSDoc sin cierre - ver " + SPEC_REF + ")"
    
    # Extraer SOLO hasta el cierre del comentario
    header = content[:end_idx + 2]  # +2 para incluir */
    
    return header


# ==========================
# FUNCIÓN DEBUG (opcional)
# ==========================

def debug_extract_headers(filepath):
    """Versión debug para ver exactamente qué está leyendo"""
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            content = f.read()
    except Exception as e:
        return f"Error: {e}"
    
    print(f"\n--- DEBUG {os.path.basename(filepath)} ---")
    print(f"Primeros 100 caracteres del archivo:")
    print(repr(content[:100]))
    
    content = content.lstrip()
    print(f"Después de lstrip (primeros 100):")
    print(repr(content[:100]))
    
    if content.startswith('/**'):
        print("✓ Encuentra /** al inicio")
        end_idx = content.find('*/', 2)
        print(f"Posición de cierre: {end_idx}")
        if end_idx != -1:
            header = content[:end_idx + 2]
            print(f"Header extraído (primeros 100):")
            print(repr(header[:100]))
            return header
    else:
        print(f"✗ No encuentra /** al inicio. Primeros caracteres: {repr(content[:20])}")
    
    return None


# ==========================
# DETECCIÓN INTELIGENTE
# ==========================

def classify_file(filename):
    name = filename.lower()

    if "page" in name:
        return "pages"
    if "component" in name:
        return "components"
    if "hook" in name:
        return "hooks"
    if "context" in name:
        return "contexts"
    if "service" in name or "api" in name:
        return "services"
    return "others"


def detect_architecture(base_path):
    if os.path.exists(os.path.join(base_path, "package.json")):
        with open(os.path.join(base_path, "package.json"), "r", encoding="utf-8") as f:
            content = f.read().lower()
            if "next" in content:
                return "Next.js"
            if "react" in content:
                return "React"
            if "vue" in content:
                return "Vue"
            return "Frontend JS (no identificado)"
    return "Arquitectura no detectada"


# ==========================
# GENERADORES
# ==========================

def generate_structure(base_path):
    path = os.path.join(base_path, "FRONTEND_STRUCTURE.txt")
    with open(path, "w", encoding="utf-8") as f:
        for root, dirs, files in os.walk(base_path):
            dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]

            level = root.replace(base_path, "").count(os.sep)
            indent = " " * 4 * level
            f.write(f"{indent}📂 {os.path.basename(root)}\n")

            subindent = " " * 4 * (level + 1)
            for file in files:
                if file not in EXCLUDE_FILES:
                    f.write(f"{subindent}📄 {file}\n")
    return path


def generate_context(base_path):
    path = os.path.join(base_path, "FRONTEND_CONTEXT.txt")
    with open(path, "w", encoding="utf-8") as out:
        out.write("# CONTEXTO: Leer " + SPEC_REF + " para formato de cabeceras y convenciones.\n\n")
        for root, dirs, files in os.walk(base_path):
            dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]

            for file in files:
                full_path = os.path.join(root, file)

                if should_include(full_path):
                    relative = os.path.relpath(full_path, base_path)
                    file_hash = get_hash(full_path)

                    out.write("\n" + "=" * 80 + "\n")
                    out.write(f"ARCHIVO: {relative}\n")
                    out.write(f"HASH: {file_hash}\n")
                    out.write("=" * 80 + "\n\n")

                    try:
                        with open(full_path, "r", encoding="utf-8") as f:
                            out.write(f.read())
                    except:
                        out.write("⚠ No se pudo leer este archivo.\n")
    return path


# ==========================
# GENERADOR CORREGIDO: Headers
# ==========================

def generate_headers(base_path):
    """
    Genera un archivo con SOLO la cabecera /** ... */ del INICIO de cada archivo.
    """
    path = os.path.join(base_path, "FRONTEND_HEADERS.txt")
    
    with open(path, "w", encoding="utf-8") as out:
        out.write("#" * 80 + "\n")
        out.write("# ENCABEZADOS - Solo bloque /** ... */ del INICIO del archivo\n")
        out.write("# CONTEXTO OBLIGATORIO: Leer " + SPEC_REF + "\n")
        out.write("#" * 80 + "\n\n")
        
        archivos_con_header = 0
        archivos_sin_header = 0
        archivos_totales = 0
        
        for root, dirs, files in os.walk(base_path):
            dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
            
            for file in sorted(files):
                full_path = os.path.join(root, file)
                
                if should_include(full_path):
                    archivos_totales += 1
                    relative = os.path.relpath(full_path, base_path)
                    file_hash = get_hash(full_path)
                    
                    # Extraer SOLO el header del inicio
                    header = extract_headers(full_path)
                    
                    if "Sin cabecera" in header:
                        archivos_sin_header += 1
                    else:
                        archivos_con_header += 1
                    
                    out.write("\n" + "=" * 80 + "\n")
                    out.write(f"ARCHIVO: {relative}\n")
                    out.write(f"HASH: {file_hash}\n")
                    out.write("-" * 40 + "\n")
                    out.write(header)
                    out.write("\n" + "=" * 80 + "\n")
        
        # Estadísticas
        out.write("\n\n" + "#" * 80 + "\n")
        out.write("# ESTADÍSTICAS\n")
        out.write("#" * 80 + "\n")
        out.write(f"Total archivos procesados: {archivos_totales}\n")
        out.write(f"Con cabecera JSDoc: {archivos_con_header}\n")
        out.write(f"Sin cabecera: {archivos_sin_header}\n")
    
    return path


def generate_map(base_path):
    architecture = detect_architecture(base_path)

    frontend_map = {
        "architecture": architecture,
        "modules": {}
    }

    for root, dirs, files in os.walk(base_path):
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]

        for file in files:
            full_path = os.path.join(root, file)

            if should_include(full_path):
                relative = os.path.relpath(full_path, base_path)
                module_name = relative.split(os.sep)[0]

                category = classify_file(file)

                if module_name not in frontend_map["modules"]:
                    frontend_map["modules"][module_name] = {
                        "pages": [],
                        "components": [],
                        "hooks": [],
                        "contexts": [],
                        "services": [],
                        "others": []
                    }

                frontend_map["modules"][module_name][category].append(relative)

    map_path = os.path.join(base_path, "FRONTEND_MAP.json")

    with open(map_path, "w", encoding="utf-8") as f:
        json.dump(frontend_map, f, indent=4)

    return map_path


def generate_summary(base_path):
    architecture = detect_architecture(base_path)
    summary_path = os.path.join(base_path, "FRONTEND_SUMMARY.md")

    with open(summary_path, "w", encoding="utf-8") as f:
        f.write("# FRONTEND AI SUMMARY\n\n")
        f.write(f"## Arquitectura Detectada\n{architecture}\n\n")
        f.write("## Reglas para IA\n")
        f.write("- No crear componentes duplicados.\n")
        f.write("- Respetar estructura actual.\n")
        f.write("- No romper rutas existentes.\n")
        f.write("\n## Archivos Generados\n")
        f.write("- `FRONTEND_STRUCTURE.txt`: Estructura de carpetas\n")
        f.write("- `FRONTEND_CONTEXT.txt`: Código completo de todos los archivos\n")
        f.write("- **`FRONTEND_HEADERS.txt`**: Solo cabecera /** ... */ del INICIO de cada archivo\n")
        f.write("- `FRONTEND_MAP.json`: Mapa arquitectónico clasificado\n")
        f.write("- `FRONTEND_SUMMARY.md`: Este resumen\n")

    return summary_path


# ==========================
# MAIN (ACTUALIZADO)
# ==========================

def main():
    parser = argparse.ArgumentParser(
        description="Genera FRONTEND_STRUCTURE.txt, FRONTEND_CONTEXT.txt, FRONTEND_HEADERS.txt, FRONTEND_MAP.json, FRONTEND_SUMMARY.md"
    )
    parser.add_argument(
        "path",
        nargs="?",
        default=None,
        help="Carpeta raíz del frontend (por defecto: carpeta donde está este script).",
    )
    parser.add_argument(
        "--gui",
        action="store_true",
        help="Elegir la carpeta con diálogo gráfico.",
    )
    parser.add_argument(
        "--interactive",
        action="store_true",
        help="Confirmar ruta y opción de debug por consola.",
    )
    args = parser.parse_args()

    if args.gui:
        root = tk.Tk()
        root.withdraw()
        print("[snapshot] Selecciona la carpeta FRONT-END")
        base_path = filedialog.askdirectory(title="Selecciona la carpeta FRONT-END")
    elif args.path:
        base_path = os.path.abspath(args.path)
    else:
        base_path = os.path.dirname(os.path.abspath(__file__))

    if not base_path:
        print("[snapshot] No seleccionaste carpeta.")
        return

    if args.interactive:
        print(f"\n[snapshot] Ruta: {base_path}")
        confirm = input("¿Es esta la carpeta correcta? (s/n): ").lower()
        if confirm != 's':
            print("[snapshot] Cancelado")
            return

        print("\n[snapshot] Generando FRONTEND...\n")
        debug_mode = input("¿Ejecutar debug en un archivo específico? (s/n): ").lower()
        if debug_mode == 's':
            file_to_debug = input("Ruta del archivo a debuggear (relativa a la raíz): ")
            full_debug_path = os.path.join(base_path, file_to_debug)
            if os.path.exists(full_debug_path):
                debug_extract_headers(full_debug_path)
            else:
                print("[snapshot] Archivo no encontrado")

            continuar = input("\n¿Continuar con la generación completa? (s/n): ")
            if continuar.lower() != 's':
                return
    else:
        print(f"\n[snapshot] Raiz: {base_path}")
        print("\n[snapshot] Generando FRONTEND...\n")

    print("Generando archivos...\n")

    s = generate_structure(base_path)
    c = generate_context(base_path)
    h = generate_headers(base_path)  # Versión corregida
    m = generate_map(base_path)
    sm = generate_summary(base_path)

    print("[snapshot] FRONTEND completado.")
    print("\nArchivos generados:")
    print(f"  Estructura: {s}")
    print(f"  Contexto: {c}")
    print(f"  Encabezados: {h}")
    print(f"  Mapa JSON: {m}")
    print(f"  Summary: {sm}")


if __name__ == "__main__":
    main()