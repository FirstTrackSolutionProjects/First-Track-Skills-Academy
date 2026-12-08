
const putObjectService = async (putURL, file, filetype) => {
    if (!putURL || !file || !filetype) {
        throw new Error('Filename and filetype are required');
    }
    try{
        const response = await fetch(putURL, {
            method: 'PUT',
            headers: {
                'Content-Type': filetype,
            },
            body: file
        });

        if (!response.ok){
            throw new Error(`S3 upload failed (${response.status})`);
        }
    } catch (error) {
        console.error(error);
        throw error;
    }
}

export default putObjectService;