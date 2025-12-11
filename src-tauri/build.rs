fn main() {
    unsafe {
        std::env::set_var("PROTOC", protobuf_src::protoc());
    }
    tauri_build::build();

    // Compile Protobuf for Rust
    let mut config = prost_build::Config::new();
    config.out_dir("src/proto_utils"); // Generate directly into src/proto_utils for easier access
                                       // In a real scenario we'd use OUT_DIR, but for simplicity we'll generate into source or use include!
                                       // Actually, let's stick to standard OUT_DIR and use include! in lib.rs or a module.
                                       // Reverting to default OUT_DIR for cleanliness.

    prost_build::compile_protos(&["../proto/spiderrock.proto"], &["../proto"]).unwrap();
}
