
import React, { useState } from "react";
import { Settings, ShieldCheck, X, Camera, PencilLine, Save} from "lucide-react";

export default function ProfilePage() {
    const [pictureModalOpen, setPictureModalOpen] = useState(false);
    const [optionsModalOpen, setOptionsModalOpen] = useState(false);
    const [userName, setUserName] = useState("João Silva");
    const [inputName, setInputName] = useState(false);
    const [userPicture, setUserPicture] = useState(null);
    const [previewPicture, setPreviewPicture] = useState(null);

    function handlePictureChange(event) {
        const file = event.target.files[0];

        if (file && file.type.startsWith("image/")) {
            setPreviewPicture(URL.createObjectURL(file));
        }
    }

    function savePicture() {
        setUserPicture(previewPicture);
        setPictureModalOpen(false);
        setPreviewPicture(null);
    }

    function closeModal() {
        setPictureModalOpen(false);
        setPreviewPicture(null);
        setOptionsModalOpen(false);
    }

    return (
        <div className="container narrow">
            <div className="profile-card">
                <div
                    className="profile-avatar"
                    onClick={() => setPictureModalOpen(true)}
                    title="Alterar foto de perfil"
                >
                    {userPicture ? (
                        <img src={userPicture} alt="Foto de perfil" />
                    ) : "JS"}
                </div>
                
                {inputName ? 
                <div className="user-name-input-div">
                    <input
                        type="text"
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                    />
                    <button
                    style={{border: "2px solid #0089b3", backgroundColor: "#0089b3", color: "white", borderRadius: 5, display: "flex", alignItems: "center", gap: 5}} 
                    onClick={(e) => setInputName(false)}>Salvar <Save size={17}/></button>
                </div>
                 : 

                <div className="user-name-div">
                    <h1 onClick={() => setInputName(true)}>{userName}</h1>
                    <button onClick={() => setInputName(true)}>
                        <PencilLine size={17} />
                    </button>
                </div>
                }
            
                
                <p>Participante • Movimento TLC</p>

                <div className="profile-actions">
                    <button onClick={() => setOptionsModalOpen(true)}>
                        <Settings size={17} /> Configurações
                    </button>
                    <button onClick={() => console.log("Privacidade")}>
                        <ShieldCheck size={17} /> Privacidade e segurança
                    </button>
                </div>
            </div>

            {pictureModalOpen && (
                <div
                    className="picture-modal-overlay"
                    onClick={closeModal}
                >
                    {/* -------------------------------------- modal da foto (janela que sobrepõe) -------------------------------------*/}           
                    <div
                        className="picture-modal"
                        onClick={event => event.stopPropagation()}
                    >
                        <button
                            className="picture-modal-close"
                            onClick={closeModal}
                            aria-label="Fechar"
                        >
                            <X size={20} />
                        </button>

                        <Camera size={28} />

                        <h2>Alterar foto de perfil</h2>
                        <p>Escolha uma imagem para o seu perfil.</p>

                        <div className="picture-preview">
                            {previewPicture || userPicture ? (
                                <img
                                    src={previewPicture || userPicture}
                                    alt="Pré-visualização"
                                />
                            ) : "JS"}
                        </div>

                        <label className="picture-upload-button">
                            Escolher imagem
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handlePictureChange}
                                hidden
                            />
                        </label>

                        <button
                            className="primary full"
                            onClick={savePicture}
                            disabled={!previewPicture}
                        >
                            Confirmar foto
                        </button>
                    </div>
                    {/* ----------------------------------------------------------------------------------------------------------------*/}
                </div>
            )}

            {optionsModalOpen && (
                <div
                    className="picture-modal-overlay"
                    onClick={closeModal}
                >
                              
                    <div className="modal" onClick={event => event.stopPropagation()}>
                        <button className="picture-modal-close" onClick={closeModal} aria-label="Fechar">
                            <X size={20} />
                        </button>

                        <Settings size={28} />

                        <h2>Configurações</h2>
                        <p style={{marginBottom: "35px"}}>Defina ou atualize os seus dados.</p>

                        <div>
                            {/*
                            valores serão puxados do banco de dados para substituir
                            */}
                            <ModalRow label="Número de telefone" value="" />
                            <ModalRow label="Endereço" value="" />
                            <ModalRow label="Email" value="" />
                            <ModalRow label="Igreja" value="" />
                        </div>
                    </div>
                    
                </div>

            )}
        </div>
    );
}

function ModalRow({label, value}) {
    const [isEditing, setIsEditing] = useState(false);
    const [rowValueProvisory, setRowValueProvisory] = useState("");
    const [rowValueSaved, setRowValueSaved] = useState(value);

    {/*
        ainda preciso criar uma função para atualizar os valores no banco de dados
    */}

    if (isEditing){
        return(
            <div className="modal-row">
                <input 
                    type="text" placeholder={label}
                    onChange={(e) => setRowValueProvisory(e.target.value)}
                    value={rowValueProvisory}
                />
                <button onClick={() => {
                    setRowValueSaved(rowValueProvisory)
                    setIsEditing(!isEditing)
                    }}>
                        Salvar <Save size={17}/>
                </button> 
            </div>
        )
    }
    else {
        return(
            <div className="modal-row">
                <div>{label}: {rowValueSaved}</div>
                <button onClick={() => setIsEditing(!isEditing)}>Editar <PencilLine size={17}/></button> 
            </div>
        )
    }
}